+++
title = "Units & Quantities"
description = "Measured quantities with their units: one canonical unit per column, conversion only at the edges, locale-aware display, affine temperatures and data sizes."
category = "Fundamentals"
order = 109
tags = ["units", "si", "ucum", "data-modeling", "standards", "databases"]
+++

A weight, a length, a duration, a temperature or a file size is a number that means nothing without its unit, and the unit is the part software loses first. It drops out of a column name, a JSON field or a function signature, and from then on every reader guesses. A wrong guess doesn't throw. NASA lost the Mars Climate Orbiter on arrival at Mars on September 23, 1999 ([NASA](https://science.nasa.gov/mission/mars-climate-orbiter/)), and its investigation board called the root cause "the failed translation of English units into metric units" in a piece of ground-based navigation software ([NASA, November 10, 1999](https://nssdc.gsfc.nasa.gov/planetary/text/mco_pr_19991110.txt)). Every number in that software looked reasonable. The units were wrong.

Money is a quantity too, but it has its own rules (minor units, currency exponents, allocation) and its own page, [Money & Amounts](/docs/money/amounts). This page is for everything physical or otherwise measured.

## My Default

- **One canonical unit per column, named in the column:** `weight_g`, `length_mm`, `duration_ms`, `distance_m`, `size_bytes`. The SI unit or a fixed decimal multiple of it, chosen once per quantity and never mixed.
- **Value plus unit** only where the unit genuinely varies per record and must survive exactly as given: a lab result, a recipe's "2 cups", a product's declared net contents. Then the unit is a code from [UCUM](https://ucum.org/ucum), stored beside the value.
- **Integers in the smallest unit that covers the precision I need,** exact decimals when a fraction of that unit matters, floats only for measurements and computation where a rounding error in the fifteenth digit is noise.
- **Conversion at the edges:** input is converted to the canonical unit once, on the way in, and back to the person's units once, on the way out. Nothing in the middle converts.
- **Display in the person's locale and measurement system,** formatted with `Intl.NumberFormat` (or the platform's CLDR-backed equivalent), rounded for reading, never rounded in storage.
- **Types that carry the unit** in application code, so adding millimeters to grams is a compile error.

## The Unit Belongs to the Quantity

The SI defines seven base units: the second, metre, kilogram, ampere, kelvin, mole and candela ([BIPM](https://www.bipm.org/en/measurement-units)). Everything else (newtons, joules, liters, kilometers per hour) is derived from them or accepted alongside them, and the authoritative reference is the [SI Brochure](https://www.bipm.org/en/publications/si-brochure), 9th edition (2019), which BIPM last updated in 2026. NIST's [SP 811](https://www.nist.gov/pml/special-publication-811), the *Guide for the Use of the International System of Units* (2008), is the practical companion: conversion factors, and the style rules for writing values. NIST notes it hasn't been updated for the SI changes that took effect on May 20, 2019, and points to SP 330 (2019) for those; its conversion factors and style rules are what I use it for.

SP 811 writes a quantity as its numerical value times its unit, and treats the pair as one thing ([section 7.1](https://www.nist.gov/pml/special-publication-811/nist-guide-si-chapter-7-rules-and-style-conventions-expressing-values)). The number alone is half a value. That gives two storage shapes.

### One Canonical Unit per Column

Most quantities in a system have one natural unit: every parcel weight, every timeout, every route distance. Fix the unit for the column and put it in the name.

```sql
CREATE TABLE parcels (
  id                UUID PRIMARY KEY DEFAULT uuidv7(),
  weight_g          BIGINT NOT NULL CHECK (weight_g > 0),
  length_mm         INTEGER NOT NULL CHECK (length_mm > 0),
  width_mm          INTEGER NOT NULL CHECK (width_mm > 0),
  height_mm         INTEGER NOT NULL CHECK (height_mm > 0),
  declared_weight   NUMERIC NOT NULL,  -- as the shipper typed it
  declared_unit     TEXT NOT NULL,     -- 'kg', '[lb_av]' (UCUM)
  created_at        TIMESTAMPTZ NOT NULL DEFAULT now()
);
```

- **The suffix is the contract.** `weight_g` can't be read as kilograms by the next engineer, the analyst writing SQL in the warehouse, or the export that feeds a carrier. A bare `weight` will be read three ways.
- **Pick the unit from the precision, not the display.** Parcels are shown in kilograms or pounds, but stored in grams, because a gram is fine enough for any carrier rate table and an integer gram never rounds.
- **One unit per quantity across the schema.** If one table has `weight_g` and another has `weight_kg`, joins and sums need a conversion in the middle, which is the thing this design avoids.
- **Keep what was typed, when it matters.** A canonical column is derived; the declared value and unit beside it is evidence, the same idea as keeping the raw input beside a normalized phone number ([Storing Both](/docs/fundamentals/phones-and-emails#storing-both)).

These columns are what [Database Naming Conventions](/docs/database/naming-conventions#types-follow-from-the-name) means by types following from the name: the suffix tells you the type and the unit at once.

### Value Plus Unit

Some quantities can't be forced into one unit without losing what the person meant. A recipe says "2 cups", not 473.176 milliliters. A lab reports glucose in mg/dL in one country and mmol/L in another, and converting between them depends on the substance. A product label declares its net contents in the unit the law required. Store these as a value and a unit code, and treat the pair as one value in code.

The unit code should come from a published system, not a free-text field. Two cover most needs:

- **[UCUM](https://ucum.org/ucum),** the Unified Code for Units of Measure, exists "to facilitate unambiguous electronic communication of quantities together with their units," machine to machine. Version 2.2 is dated June 17, 2024. Every symbol has a case-sensitive form and a case-insensitive variant, and the two aren't interchangeable; text in curly braces is an annotation that carries no meaning (`kg{total}` is `kg`), so `{tablet}` labels a count without changing its unit. Health data uses it: FHIR's `Quantity` has `value`, `comparator`, `unit` (human-readable), `system` and `code`, says a coded unit "SHOULD be a UCUM code" where one exists, and requires a `system` whenever a `code` is present ([FHIR R5 datatypes](https://hl7.org/fhir/datatypes.html)). The health tech book covers how certified systems use it ([Terminology & Coding](/books/health-tech/terminology-and-coding)).
- **[UN/CEFACT Recommendation 20](https://unece.org/trade/uncefact/cl-recommendations),** *Codes for Units of Measure Used in International Trade*, gives three-character codes such as `MTR` (metre), `LTR` (litre) and `MTK` (square metre), the codes invoices, customs filings and EDI messages expect ([OPC Foundation's reference to Recommendation 20](https://reference.opcfoundation.org/specs/OPC-10000-8/c-3)). <!-- source-gap: rec20-codes | secondary | that the UN/CEFACT unit code list is Recommendation 20 (tied only by the OPC Foundation's reproduction) | closes with: the UNECE Recommendation 20 annexes fetched directly (unece.org returned 403 to automated fetches) | checked: 2026-12-14 --> The three codes and their names are in UN/CEFACT's own published vocabulary ([UN/CEFACT Vocabulary: UnitMeasureCode](https://vocabulary.uncefact.org/UnitMeasureCode)); that this list is Recommendation 20 I confirmed through the OPC Foundation's reproduction, because UNECE's own Recommendation 20 pages didn't load for me. Use it at the boundary with trading partners, and map it to your canonical units on the way in.

UCUM is my default inside a system because it's built to be parsed and converted; Recommendation 20 codes are an edge format. A warehouse's "each", "case" and "pallet" aren't physical units at all, they're packaging levels with conversions that differ per item, and they belong in a table keyed by item ([Items, Units and Packaging](/books/logistics/warehouse-management#items-units-and-packaging)).

## Integers, Decimals or Floats

| Representation | Fits | Watch for |
| -------------- | ---- | --------- |
| Integer in the smallest unit (`BIGINT`, `int64`) | Counts, sizes, durations, weights and lengths with a known resolution | Choosing a unit too coarse; overflow if the unit is tiny and values are huge |
| Exact decimal (`NUMERIC`, a decimal type) | Rates, prices per unit, declared values that must round-trip as typed | Speed, and languages without a native decimal type |
| Float (`DOUBLE PRECISION`, `float64`, `f64`) | Sensor readings, scientific values, anything computed with trigonometry or logarithms | Decimal fractions aren't exact; sums drift; equality comparisons fail |

- **Integers are exact and compare exactly.** A signed 64-bit integer runs to 9,223,372,036,854,775,807 ([Go specification](https://go.dev/ref/spec#Numeric_types)), so grams, millimeters, milliseconds and bytes all fit with room for any real value. Go's own `time.Duration` is this design: "an int64 nanosecond count," which limits it to about 290 years ([Go: time](https://pkg.go.dev/time#Duration)).
- **Floats are approximations, and that's fine for measurements.** An `f64` is IEEE 754 binary64, and Rust documents that only decimal numbers of up to 15 significant digits survive a round trip through one ([Rust: f64](https://doc.rust-lang.org/std/primitive.f64.html)). A thermometer isn't accurate to 15 digits, so a float holds its reading with room to spare. What a float can't do is be exact: 12 inches through a float conversion to millimeters can come back as 304.79999999999995 rather than 304.8.
- **Rounding is a decision, made once.** Convert in full precision and round to the storage unit at the end, with a named rule. [Rounding](/docs/money/amounts#rounding) on the money page covers half-even and allocating remainders; the same rules apply to splitting a pallet's weight across its cases.
- **JSON numbers inherit the reader's limits.** Many parsers read every number as a double, so integers above 2^53 - 1 go as strings ([Large Integers](/docs/requests/json-conventions#large-integers)). Byte counts on large storage systems are where a unit quantity can actually get there.

## Conversion at the Edges

The Mars Climate Orbiter's units went wrong inside ground software, and the first contributing factor the board listed was that the errors went undetected in the ground models of the spacecraft's small thruster firings ([NASA](https://nssdc.gsfc.nasa.gov/planetary/text/mco_pr_19991110.txt)). A unit mismatch in the middle of a pipeline has no natural place to be caught. The defense is structural: one canonical unit inside the system, and conversion only where data enters or leaves.

- **On the way in,** parse the value and its unit together, convert to the canonical unit once, round once, and store. A form that takes pounds sends pounds and says so; the server converts.
- **On the way out,** convert from the canonical unit to what the reader needs: the person's measurement system for display, the carrier's unit for a label, the partner's Recommendation 20 code for an invoice.
- **Nowhere in between.** Services, queues, jobs and warehouse tables all speak the canonical unit. A function that receives a quantity in anything else is an edge, and should look like one.
- **Conversion factors come from a source and live in one place.** NIST's [Appendix B.9](https://www.nist.gov/pml/special-publication-811/nist-guide-si-appendix-b-conversion-factors/nist-guide-si-appendix-b9) marks exact factors in bold: 1 inch is exactly 2.54 × 10^-2 m, and t/°C = (t/°F - 32)/1.8 exactly, while others, such as the pound-force at 4.448 222 N, are rounded. Copy the factor with its precision, and test the conversion with a value from the table.
- **Round trips aren't free.** Twelve inches stored as whole millimeters is 305 mm, which comes back as 12.0079 inches. If the person must see exactly what they typed, keep the declared value and unit ([Value Plus Unit](#value-plus-unit)); if the canonical value is what matters, round the display.

In application code, the unit belongs in the type, so the compiler checks what a column name only documents. Go's named types are distinct from each other even when both are `int64` ("a named type is always different from any other type," [Go specification](https://go.dev/ref/spec#Type_identity)); Rust gets the same from newtypes:

```go tab="Go"
// Millimeters and Grams are storage units. The type is the unit.
type Millimeters int64
type Grams int64

// Inches exists only at the edge, for input and display.
type Inches float64

// 1 in = 25.4 mm exactly (NIST SP 811, Appendix B.9).
const mmPerInch = 25.4

// Millimeters converts once, on the way in, and rounds once.
func (in Inches) Millimeters() Millimeters {
	return Millimeters(math.Round(float64(in) * mmPerInch))
}

func (mm Millimeters) Inches() Inches {
	return Inches(float64(mm) / mmPerInch)
}

type Parcel struct {
	LengthMM Millimeters `json:"length_mm"`
	WeightG  Grams       `json:"weight_g"`
}

p := Parcel{LengthMM: Inches(12).Millimeters(), WeightG: 1250}
// {"length_mm":305,"weight_g":1250}

// p.LengthMM + p.WeightG
// invalid operation: mismatched types Millimeters and Grams
```

```rust tab="Rust"
use serde::Serialize;

/// Storage units as newtypes. The type is the unit.
#[derive(Clone, Copy, Debug, PartialEq, Serialize)]
struct Millimeters(i64);

#[derive(Clone, Copy, Debug, PartialEq, Serialize)]
struct Grams(i64);

/// 1 in = 25.4 mm exactly (NIST SP 811, Appendix B.9).
const MM_PER_INCH: f64 = 25.4;

impl Millimeters {
    /// Converts once, on the way in, and rounds once.
    fn from_inches(inches: f64) -> Self {
        Millimeters((inches * MM_PER_INCH).round() as i64)
    }

    fn to_inches(self) -> f64 {
        self.0 as f64 / MM_PER_INCH
    }
}

#[derive(Serialize)]
struct Parcel {
    length_mm: Millimeters,
    weight_g: Grams,
}

let p = Parcel { length_mm: Millimeters::from_inches(12.0), weight_g: Grams(1250) };
// {"length_mm":305,"weight_g":1250}

// p.length_mm + p.weight_g
// error[E0369]: cannot add `Grams` to `Millimeters`
```

For full dimensional analysis in Rust, the [`uom`](https://docs.rs/uom/latest/uom/) crate (0.38.0) types every quantity by its dimension, so a length divided by a time is a velocity and a length plus a time doesn't compile. It normalizes every value to the quantity's base unit, which its documentation warns can make values imprecise or unrepresentable: with `i32` storage, 1 centimeter becomes 0.01 meter, which an integer can't hold. I use it with `f64` for computation and keep storage in integer columns. In Go I use named types like the ones above; I haven't found a units library I'd make a default.

## Display: Locale and Measurement System

What a person sees is a formatting decision made at the last moment, from the stored canonical value. Two things vary by person: how a number is written (separators, spacing, the unit's name and plural form) and which units they expect.

Unicode's CLDR holds both. Its unit preference data maps a quantity category, a usage such as `person-height` or `road`, and a region to a ranked list of units, and it defines three measurement systems: metric, `ussystem` ("the inch-pound system as used in the US") and `uksystem` (British Imperial, "differing mostly in units of volume") ([UTS #35, Part 6, CLDR 49](https://www.unicode.org/reports/tr35/tr35-info.html#Unit_Preferences)). A road distance in the US is miles and a person's height in the UK may be feet and inches, so "the user's locale" isn't enough; let people choose their system and store the choice as a preference.

In the browser, `Intl.NumberFormat` formats units from CLDR's data. `style: "unit"` takes a `unit` from the sanctioned list in `Intl.supportedValuesOf("unit")`, two units combine with `-per-`, and `unitDisplay` is `short` (the default), `narrow` or `long` ([MDN: Intl.NumberFormat](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Intl/NumberFormat/NumberFormat), [MDN: supportedValuesOf](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Intl/supportedValuesOf)).

```js
// Convert first, from the canonical value; Intl only formats.
const kg = 72_457 / 1000; // weight_g from the API

new Intl.NumberFormat("en-US", { style: "unit", unit: "kilogram", maximumSignificantDigits: 3 })
  .format(kg); // "72.5 kg"

new Intl.NumberFormat("de-DE", { style: "unit", unit: "kilometer-per-hour" })
  .format(88.5); // "88,5 km/h"

new Intl.NumberFormat("en-US", { style: "unit", unit: "pound", unitDisplay: "long", maximumFractionDigits: 1 })
  .format(159.7); // "159.7 pounds"
```

- **`Intl` doesn't convert.** Passing grams with `unit: "pound"` prints grams labeled as pounds. Convert from the canonical unit with your own tested factors, then format.
- **Let the formatter place the unit.** Spacing, order and plural forms vary by locale; SP 811 puts a space between number and symbol, including "30.2 °C," and reserves the no-space form for the plane-angle degree, minute and second ([section 7.2](https://www.nist.gov/pml/special-publication-811/nist-guide-si-chapter-7-rules-and-style-conventions-expressing-values)). Concatenating `value + "kg"` gets this wrong somewhere.
- **Server-rendered output uses the same data.** Any CLDR-backed formatter will do; the rule is that no code builds unit strings by hand. The UI side of formatting is in [Internationalization](/docs/frontend/internationalization#formatting-use-intl-not-strings).

## Precision and Significant Figures

The digits in a stored number are not a claim about how well it was measured. A scale that reads to the nearest 10 g gives 1,250 g; the column holds 1250 and can't tell you the last digit was a guess. FHIR's `Quantity` notes that its value "includes an implicit precision in the presentation of the value" ([FHIR R5 datatypes](https://hl7.org/fhir/datatypes.html)), which is why it's a decimal there and not a float: `1.50` and `1.5` say different things.

- **Store the resolution or uncertainty when it matters.** A `weight_resolution_g` or an `accuracy_m` column beside the value, the same pattern as a GPS fix's accuracy ([Precision Isn't Accuracy](/docs/fundamentals/coordinates-and-geometry#precision-isn-t-accuracy)).
- **Don't round storage to display precision.** Store what the instrument gave you, in the canonical unit; round on the way out.
- **Round display to meaningful digits.** `maximumSignificantDigits` in `Intl.NumberFormat` takes 1 to 21 ([MDN](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Intl/NumberFormat/NumberFormat)). A converted value shows no more precision than the original had: 305 mm shown as "12.0079 in" claims a precision nobody measured.

## Temperatures Are Affine

Most units are ratio scales: 0 g means no mass, 2 kg is twice 1 kg, and adding two weights gives a weight. Celsius and Fahrenheit aren't. Their zero is a chosen point, so a temperature is a position on a scale, not an amount of something. SP 811 defines Celsius temperature as t = T - T0, where T0 = 273.15 K by definition, and notes that a temperature difference has the same numerical value in kelvins and degrees Celsius ([section 4.2.1.1](https://www.nist.gov/pml/special-publication-811/nist-guide-si-chapter-4-two-classes-si-units-and-si-prefixes)).

- **Temperatures don't add.** 10 °C plus 20 °C isn't 30 °C of anything, and 20 °C isn't twice as warm as 10 °C. Subtracting two temperatures gives a difference; adding a difference to a temperature gives a temperature; averaging temperatures is fine.
- **Points and differences convert differently.** A reading converts with the offset, t/°F = 1.8 × t/°C + 32. A difference converts without it: a 5 °C rise is a 9 °F rise, not 41 °F. Mixing them up is the classic bug.
- **Name them apart.** `temperature_c` for a reading and `temperature_delta_c` for a change, and distinct types in code.

`uom` makes this a type error: it has `ThermodynamicTemperature` and `TemperatureInterval`, and "addition and subtraction are not implemented for thermodynamic temperature" ([uom: thermodynamic_temperature](https://docs.rs/uom/latest/uom/si/thermodynamic_temperature/index.html)).

```go tab="Go"
// Celsius is a point on a scale; CelsiusDelta is a difference between two.
type Celsius float64
type CelsiusDelta float64

func (t Celsius) Add(d CelsiusDelta) Celsius    { return t + Celsius(d) }
func (t Celsius) Sub(u Celsius) CelsiusDelta    { return CelsiusDelta(t - u) }
func (t Celsius) Fahrenheit() float64           { return float64(t)*1.8 + 32 }
func (d CelsiusDelta) FahrenheitDelta() float64 { return float64(d) * 1.8 }

morning := Celsius(10)
afternoon := morning.Add(5)                           // 15 °C
fmt.Println(afternoon.Fahrenheit())                   // 59
fmt.Println(afternoon.Sub(morning).FahrenheitDelta()) // 9
```

```rust tab="Rust"
use uom::si::f64::{TemperatureInterval, ThermodynamicTemperature};
use uom::si::temperature_interval;
use uom::si::thermodynamic_temperature::{degree_celsius, degree_fahrenheit};

let morning = ThermodynamicTemperature::new::<degree_celsius>(10.0);
let rise = TemperatureInterval::new::<temperature_interval::degree_celsius>(5.0);
let afternoon = morning + rise; // 15 °C
println!("{}", afternoon.get::<degree_fahrenheit>()); // about 59, as an f64

// morning + afternoon
// error[E0308]: mismatched types
```

Go's named types can't stop someone writing `morning + afternoon` directly, since both are `Celsius`; only the methods make the intent visible. Keep the arithmetic behind them.

## Data Sizes

A kilobyte is 1,000 bytes. The SI prefixes are decimal multiples ([BIPM: SI prefixes](https://www.bipm.org/en/measurement-units/si-prefixes)), and the IEC approved separate binary prefixes in December 1998, first published as an amendment to IEC 60027-2 in January 1999: kibi (Ki, 2^10), mebi (Mi, 2^20), gibi (Gi, 2^30) and up. NIST's example: 1 MiB is 1,048,576 B, and 1 MB is 1,000,000 B ([NIST: Prefixes for binary multiples](https://physics.nist.gov/cuu/Units/binary.html)). The current home for them is [IEC 80000-13](https://webstore.iec.ch/en/publication/87379), whose second edition (February 11, 2025) replaced the 2008 edition, with "addition of new prefixes for binary multiples" as its significant change.

- **Store bytes, as integers.** `size_bytes BIGINT`. Never `size_kb`, which someone will read as 1,024.
- **Label what you compute.** 1,500,000,000 bytes is 1.5 GB or 1.4 GiB. Both are right; "1.4 GB" is wrong. When a number comes from someone else (a disk's capacity, a plan's quota, a cloud bill), check which definition they use before comparing it with yours.
- **`Intl` only has the decimal ones.** The sanctioned units include `kilobyte`, `megabyte`, `gigabyte` and so on, and no `kibibyte` ([MDN: supportedValuesOf](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Intl/supportedValuesOf)). For binary display, format the number with `Intl.NumberFormat` and append the IEC symbol.
- **Bits and bytes differ by eight.** Network rates are often given in bits per second and storage in bytes; name the field `_bits_per_second` or `_bytes` so the factor of eight never has to be guessed.

Unit symbols are case-sensitive, and the difference matters: OpenTelemetry's metrics API says "`kb` and `kB` are different units" ([OpenTelemetry: Metrics API](https://opentelemetry.io/docs/specs/otel/metrics/api/)). Units for metrics and dashboards are covered in [Metrics](/docs/observability/metrics).

## Units in APIs

An API field carries its unit the same two ways a column does.

```json
{
  "weight_g": 1250,
  "length_mm": 305,
  "timeout_ms": 30000,
  "size_bytes": 1500000000,
  "net_contents": { "value": 2, "unit": "[cup_us]" }
}
```

- **A unit suffix for fixed units.** `timeout_ms`, `ttl_seconds` and `weight_g` say the unit where the value is, the same convention [Time & Date Formats](/docs/fundamentals/time#durations-iso-8601) uses for machine durations. [JSON Field Conventions](/docs/requests/json-conventions#naming) asks for full words over abbreviations; a unit symbol isn't an abbreviation of the field's meaning, but spell the unit out (`_seconds`, `_bytes`) wherever the symbol could be misread.
- **Spell out where lowercase collides.** snake_case lowercases everything, and SI prefixes are case-sensitive: `m` is milli and `M` is mega ([BIPM: SI prefixes](https://www.bipm.org/en/measurement-units/si-prefixes)). `power_mw` is milliwatts or megawatts; `power_megawatts` isn't.
- **An explicit unit field when it varies.** `{"value": 2, "unit": "[cup_us]"}`, with the unit as a UCUM code and the scheme documented once for the whole API, as FHIR's `Quantity` does with its `system`.
- **Never a bare number for a measured quantity,** and never a unit the client has to infer from the account's country. A default unit works until the first customer in the other system, then every stored value is ambiguous, the same failure [Money & Amounts](/docs/money/amounts#currency-is-always-explicit) avoids with currency.
- **Changing a field's unit is a breaking change.** Add a new field with the new suffix, deprecate the old one ([Versioning](/docs/api-design/versioning)).

## Checklist

- Every quantity column has its unit in the name (`weight_g`, `duration_ms`, `size_bytes`), one unit per quantity across the schema.
- Value plus a UCUM unit code only where the unit varies per record or must round-trip as typed; trade-partner codes (Recommendation 20) mapped at the boundary.
- Integers in the smallest needed unit by default; exact decimals for rates and declared values; floats for measurements and computation, never for equality.
- Conversion once on the way in and once on the way out, with factors copied from NIST Appendix B with their precision, and tests against the table.
- Rounding happens once, with a named rule ([Rounding](/docs/money/amounts#rounding)).
- Units in application types: Go named types, Rust newtypes or `uom`.
- Display from CLDR data (`Intl.NumberFormat` with `style: "unit"`) in the person's chosen measurement system; no hand-built unit strings.
- Resolution or accuracy stored beside measured values where it matters; display rounded to meaningful digits.
- Temperatures stored as readings and differences named apart; no adding two temperatures.
- Byte counts stored as integer bytes; displayed with the right prefix, SI or IEC, and labeled to match.
- API fields carry a unit suffix or an explicit unit field; a unit change is a new field.

## References

**Specifications**

- [BIPM: The International System of Units (SI Brochure)](https://www.bipm.org/en/publications/si-brochure), the 9th edition (2019), updated 2026
- [BIPM: SI base units](https://www.bipm.org/en/measurement-units), the seven base units
- [BIPM: SI prefixes](https://www.bipm.org/en/measurement-units/si-prefixes), decimal multiples, quecto through quetta
- [NIST SP 811: Guide for the Use of the SI](https://www.nist.gov/pml/special-publication-811), the 2008 guide and its note on SP 330
- [NIST SP 811, Chapter 4](https://www.nist.gov/pml/special-publication-811/nist-guide-si-chapter-4-two-classes-si-units-and-si-prefixes), Celsius temperature and temperature differences
- [NIST SP 811, Chapter 7](https://www.nist.gov/pml/special-publication-811/nist-guide-si-chapter-7-rules-and-style-conventions-expressing-values), value and unit, and spacing rules
- [NIST SP 811, Appendix B.9](https://www.nist.gov/pml/special-publication-811/nist-guide-si-appendix-b-conversion-factors/nist-guide-si-appendix-b9), conversion factors by kind of quantity, exact ones in bold
- [NIST: Prefixes for binary multiples](https://physics.nist.gov/cuu/Units/binary.html), kibi through exbi and their IEC history
- [IEC 80000-13:2025](https://webstore.iec.ch/en/publication/87379), quantities and units in information science, binary prefixes
- [UCUM: The Unified Code for Units of Measure](https://ucum.org/ucum), version 2.2, machine-readable unit codes
- [UN/CEFACT Recommendations](https://unece.org/trade/uncefact/cl-recommendations), including Recommendation 20, codes for units of measure in trade
- [Unicode UTS #35, Part 6: Supplemental](https://www.unicode.org/reports/tr35/tr35-info.html#Unit_Preferences), CLDR unit preferences, measurement systems and conversion data
- [HL7 FHIR R5: Datatypes](https://hl7.org/fhir/datatypes.html), `Quantity` with UCUM codes

**Reference**

- [MDN: Intl.NumberFormat() constructor](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Intl/NumberFormat/NumberFormat), `style: "unit"`, `unitDisplay` and significant digits
- [MDN: Intl.supportedValuesOf()](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Intl/supportedValuesOf), the sanctioned unit identifiers
- [OPC Foundation: UNECE syntax reference](https://reference.opcfoundation.org/specs/OPC-10000-8/c-3), Recommendation 20 codes as used in OPC UA
- [UN/CEFACT Vocabulary: UnitMeasureCode](https://vocabulary.uncefact.org/UnitMeasureCode), unit codes and names, including `MTR` (metre), `LTR` (litre) and `MTK` (square metre)
- [The Go Programming Language Specification](https://go.dev/ref/spec#Numeric_types), `int64`, `float64` and named type identity
- [Go: time.Duration](https://pkg.go.dev/time#Duration), a unit in the type as an int64 nanosecond count
- [Rust: f64](https://doc.rust-lang.org/std/primitive.f64.html), IEEE 754 binary64 and its 15 round-trip digits
- [uom](https://docs.rs/uom/latest/uom/), type-safe dimensional analysis for Rust
- [OpenTelemetry: Metrics API](https://opentelemetry.io/docs/specs/otel/metrics/api/), case-sensitive unit strings

**In practice**

- [NASA: Mars Climate Orbiter failure board releases report](https://nssdc.gsfc.nasa.gov/planetary/text/mco_pr_19991110.txt), November 10, 1999, the root cause and contributing factors
- [NASA: Mars Climate Orbiter](https://science.nasa.gov/mission/mars-climate-orbiter/), mission dates and the units error
