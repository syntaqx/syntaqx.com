+++
title = "Cryptography & TLS"
description = "Crypto you configure, not build: TLS profiles, certificate automation for 47-day lifetimes, internal PKI, algorithms to retire and post-quantum first steps."
category = "Security"
order = 730
tags = ["security", "cryptography", "tls", "certificates", "pki", "post-quantum"]
+++

Almost every cryptographic failure in a product team's code is a composition failure, not a broken cipher: a nonce reused with AES-GCM, an unauthenticated mode, a comparison that leaks timing, a key derived from a password with a fast hash, a certificate check turned off "for now." The primitives are fine. The way they were put together isn't, and nothing in a test suite notices.

My rule: **don't build cryptography; configure it.** Use the platform's encryption (TLS at the edge and the load balancer, KMS for keys, the database's storage encryption) or a vetted library's high-level API: [libsodium](https://libsodium.gitbook.io/doc), which describes its design choices as emphasizing "security and ease of use"; Google's [Tink](https://developers.google.com/tink), "secure and easy-to-use cryptographic APIs" across languages; [age](https://github.com/FiloSottile/age) for encrypting files, with "no config options"; or your language's standard library at its highest level (Go's `crypto/tls`, for example). If your code names a block cipher mode, picks a nonce or pads a message, it's working one layer too low. What's left after that rule is configuration and lifecycle: which protocol versions and algorithms are allowed, how certificates get renewed, where keys live, and how you'll change any of it when an algorithm falls. The same applies to code an AI assistant writes: a generated "encrypt" helper built on raw AES is the same composition risk, just faster to produce.

## TLS Configuration

My default: **TLS 1.3 preferred, TLS 1.2 as the minimum, the intermediate profile as the starting configuration.**

- **The protocol floor.** RFC 9325 (BCP 195, 2022) says implementations "MUST support TLS 1.2" and "MUST prefer to negotiate TLS 1.3 over earlier versions of TLS." RFC 8996 (2021) "formally deprecates" TLS 1.0 and 1.1. Go's `crypto/tls` already uses TLS 1.2 as its default minimum, for clients and servers.
- **The intermediate profile.** Mozilla's Server Side TLS guidelines, the long-standing reference for server configuration, have moved to a community working group as [TLSRef](https://docs.tlsref.org/). Version 6.0 has two profiles: modern (TLS 1.3 only) and intermediate, described as "General-purpose servers with a variety of clients, recommended for almost all systems." Intermediate allows TLS 1.2 and 1.3, six TLS 1.2 suites (ECDHE with AES-GCM or ChaCha20-Poly1305, so every one is forward secret and authenticated), the key exchange groups X25519MLKEM768, X25519, P-256 and P-384, an ECDSA P-256 certificate preferred with RSA 2048 acceptable, and HSTS for two years. Version 6.0 dropped the old profile entirely.
- **Generate, don't hand-write.** The [TLSRef Configurator](https://configurator.tlsref.org/) (formerly Mozilla's SSL Config Generator) emits the profile for nginx, Apache, HAProxy and others. On a managed load balancer or CDN, pick the provider's policy that matches it instead of listing ciphers.
- **HSTS** once every hostname serves HTTPS, with the preload caveats in [HSTS and Preload](/docs/security/security-headers#hsts-and-preload).

The intermediate profile in nginx, with OpenSSL 3.5 or later for the hybrid group:

```nginx
server {
    listen 443 ssl;
    http2 on;

    ssl_certificate     /etc/ssl/example.com/fullchain.pem;
    ssl_certificate_key /etc/ssl/example.com/privkey.pem;

    ssl_protocols TLSv1.2 TLSv1.3;
    ssl_ecdh_curve X25519MLKEM768:X25519:prime256v1:secp384r1;
    ssl_ciphers ECDHE-ECDSA-AES128-GCM-SHA256:ECDHE-RSA-AES128-GCM-SHA256:ECDHE-ECDSA-AES256-GCM-SHA384:ECDHE-RSA-AES256-GCM-SHA384:ECDHE-ECDSA-CHACHA20-POLY1305:ECDHE-RSA-CHACHA20-POLY1305;
    ssl_prefer_server_ciphers off;

    add_header Strict-Transport-Security "max-age=63072000" always;
}
```

### Where TLS Terminates

TLS protects a hop, not a request. Behind a CDN there are at least two hops (visitor to edge, edge to origin), and often a third from the load balancer to the service. Every hop that leaves a machine is encrypted and verifies the certificate of the next one; a padlock in the browser says nothing about the legs behind it. Edge-to-origin modes, origin locks and the "Flexible" trap are in [Edge Protection](/docs/security/edge-protection). Inside the network, decide deliberately whether the load balancer re-encrypts to the service: for regulated data in transit, it does, and [Zero Trust](/docs/security/zero-trust#service-identity-and-east-west-mtls) covers mTLS between services.

## Certificate Lifecycle

The maximum lifetime of a publicly trusted TLS certificate is shrinking on a fixed schedule. CA/Browser Forum Ballot SC-081v3, adopted in April 2025, takes it from 398 days to 47 by March 2029, and the Baseline Requirements' Relevant Dates table sets the steps:

| Issued on or after | Maximum validity | Domain validation reuse |
| --- | --- | --- |
| 15 Mar 2026 | 200 days | 200 days |
| 15 Mar 2027 | 100 days | 100 days |
| 15 Mar 2029 | 47 days | 10 days |

The reuse column matters as much as the lifetime: at 10 days, nearly every renewal is a fresh domain validation, so a renewal that worked last time proves little about the next one. CAs are moving faster than the floor. Let's Encrypt's default profile moves to 64-day certificates on February 10, 2027 and 45-day certificates on February 16, 2028, and it warns that "renewing at a hardcoded interval of 60 days will no longer be sufficient." The history, the reasoning and the end of OCSP are in [Shorter Lifetimes, Revocation & Distrust](/books/hosting-and-cloud/certificate-lifetimes-and-distrust).

The consequence is simple: **a certificate a person renews is an outage on a schedule.** Automation is mandatory, and it has four parts:

- **ACME everywhere.** Every certificate is issued and renewed by an ACME client or by a managed platform that does it for you (a CDN, a cloud load balancer's managed certificates). Use ACME Renewal Information where the client supports it, so the CA tells you when to renew; Let's Encrypt suggests about two-thirds of the way through the lifetime otherwise. How ACME, ARI and profiles work is in [ACME & Certificates at Hosting Scale](/books/hosting-and-cloud/acme-at-scale).
- **Renewal monitoring from outside.** Alert on the certificate actually served, not on the renewal job's exit code: a renewed certificate that never got reloaded is still expiring. Alert at a fraction of the lifetime (a third remaining), not a fixed number of days, so the threshold survives the next lifetime cut.
- **An inventory.** Every certificate, where it's served, which CA issued it, what renews it and who owns it. Certificate Transparency logs are the cross-check: Chrome requires "all publicly-trusted TLS certificates" to be CT compliant, so every public certificate for your domains is in a public log, including ones nobody on the team remembers ordering.
- **CAA records** naming the CAs you use, so no other CA may issue for your domains ([CAA Records](/docs/security/dns-and-email#caa-records)). Keep a second ACME CA allowed and tested, so a CA outage or distrust is a configuration change.

Certificate pinning in clients works against all of this: a pinned leaf certificate breaks at every renewal, and renewals now come every few weeks. If a mobile app must pin, pin to a set of public keys that includes a backup, and treat the pin set as something you ship ahead of every key change.

## Internal PKI and mTLS

Public CAs issue only for names they can validate on the public internet, and their certificates are the wrong tool for service-to-service identity anyway. You need an internal CA when services authenticate each other with mTLS, when private hostnames need TLS, or when devices and workloads need certificates as identity.

My default is a managed private CA, not one you run:

- **[AWS Private CA](https://docs.aws.amazon.com/privateca/latest/userguide/PcaWelcome.html)** builds root and subordinate hierarchies without an on-premises CA. Its short-lived certificate mode issues certificates "with a maximum validity period of seven days," which "can be deployed without a revocation mechanism in place," and costs less than its general-purpose mode.
- **[Google Cloud Certificate Authority Service](https://docs.cloud.google.com/certificate-authority-service/docs/ca-service-overview)** is the Google Cloud equivalent.
- **[step-ca](https://smallstep.com/docs/step-ca/)** is the open-source option when you run it yourself: an online CA for X.509 and SSH certificates that speaks ACME internally and issues "short-lived certificates with automated enrollment, renewal, and passive revocation."
- **A service mesh** often brings its own CA and rotates workload certificates for you ([Zero Trust](/docs/security/zero-trust#service-identity-and-east-west-mtls)).

The rules are the same whichever you pick. The root key sits in an HSM or the provider's equivalent and signs only intermediates; workloads get certificates lasting hours or days, renewed automatically, so expiry does the work revocation can't; certificates carry a workload identity (a SPIFFE ID, a service name), and authorization checks that identity, not just "has a certificate from the internal CA." An internal CA with five-year leaf certificates and a renewal runbook is a future outage and a future breach at once.

## Algorithm Choices

Most of the time the library or platform chooses for you. When you do choose, choose from the left column, and find and remove the right.

| Purpose | Use | Retire |
| --- | --- | --- |
| Symmetric encryption | AES-256-GCM, ChaCha20-Poly1305 (RFC 8439), through a library that handles nonces | 3DES, RC4, any unauthenticated mode (CBC without a MAC, ECB) |
| Signatures | Ed25519, ECDSA P-256 | RSA under 2048 bits, DSA, anything signed with SHA-1 or MD5 |
| Key exchange | X25519, or the hybrid X25519MLKEM768 where supported | Static RSA key transport, finite-field DH under 2048 bits |
| Hashing | SHA-256 and the rest of SHA-2, SHA-3 | MD5, SHA-1 |
| Passwords | Argon2id, scrypt, bcrypt for legacy ([Authentication](/docs/security/authentication)) | Any fast hash, salted or not; anything reversible |
| Protocols | TLS 1.3, TLS 1.2 with the intermediate profile | SSL, TLS 1.0, TLS 1.1 |

What the sources say about the right-hand column:

- **NIST SP 800-131A Rev. 2** (2019) disallows two-key TDEA for encryption and three-key TDEA "after December 31, 2023," disallows signature keys under 112 bits of security strength (for RSA, a modulus under 2048 bits), and disallows SHA-1 for digital signature generation except where protocol-specific guidance allows it. Rev. 3, an initial public draft since October 2024, proposes retiring ECB as a confidentiality mode and DSA for signature generation, a schedule to retire SHA-1, and a move from 112-bit to 128-bit security strength.
- **NIST IR 8547** (final, October 2026) notes that SHA-1 "is currently deprecated for all remaining technical applications" and will be disallowed in FIPS-validated modules after 2030.
- **The IETF:** RFC 7465 (2015) says "TLS clients MUST NOT include RC4 cipher suites"; RFC 6151 (2011) says "MD5 is no longer acceptable where collision resistance is required such as digital signatures"; RFC 8996 deprecates TLS 1.0 and 1.1.

Retiring an algorithm starts with finding it: TLS scans of every endpoint you serve (and the ones you call), a search of code and dependencies for the old names, and the KMS key inventory. The hard ones are never the web servers; they're the partner SFTP integration, the payment terminal, the vendor's webhook client and the internal service nobody has redeployed in four years.

## Key Management

Keys belong in a KMS or HSM, used through an API and never exported, with envelope encryption so the KMS only ever wraps small data keys. [Encryption at Rest](/docs/security/encryption-at-rest) owns the details: the key hierarchy, rotation as re-wrap and re-encrypt, crypto-shredding, and logging every decrypt. [Keys Are Not Secrets](/docs/security/secrets-management#keys-are-not-secrets) covers why a key in a secrets manager is a step down from one in a KMS. Signing keys for releases are in [Software Updates](/docs/security/software-updates).

The parts that belong here are the ones that decide whether you can change cryptography later:

- **Separation of duties.** The people who administer keys (create, rotate, set policy, schedule deletion) aren't the identities that use them, and nobody can do both without a second person or an alert.
- **One purpose per key.** A key that encrypts and signs, or encrypts two kinds of data, can't be rotated or retired without breaking both.
- **Every ciphertext and signature names its key and algorithm.** A key ID and version stored beside the data is what makes rotation and algorithm migration possible without guessing.

## Post-Quantum

A large enough quantum computer would break RSA, elliptic-curve signatures and elliptic-curve and finite-field key exchange; NIST describes symmetric primitives (block ciphers, AEADs, hashes, KDFs) as "significantly less vulnerable to known quantum attacks." NIST published the replacements on August 13, 2024: **FIPS 203** (ML-KEM, key encapsulation, from CRYSTALS-Kyber), **FIPS 204** (ML-DSA, signatures, from CRYSTALS-Dilithium) and **FIPS 205** (SLH-DSA, stateless hash-based signatures, from SPHINCS+).

**Key exchange comes first because of "harvest now, decrypt later":** NIST describes adversaries who "collect encrypted data now with the goal of decrypting it once quantum technology matures." Traffic recorded today is exposed the day a quantum computer exists; a signature only has to hold until it's verified. That's why the deployed answer is a hybrid key exchange, **X25519MLKEM768**, which combines classical X25519 with ML-KEM-768 so the connection stays as strong as X25519 even if ML-KEM turns out weaker than hoped. It's standardized in RFC 10024 (August 2026) and already the default in much of the stack:

- **Browsers:** Cloudflare's October 2025 review lists X25519MLKEM768 on by default in Chrome on desktop and Android, Firefox on desktop, and Apple's iOS, iPadOS and macOS 26, and reports that over half of human traffic to Cloudflare is post-quantum encrypted.
- **Edges:** every Cloudflare site served over TLS 1.3 supports the hybrid, and Cloudflare supports it toward origins, though in 2025 only 3.7% of origins did.
- **Libraries:** Go's `crypto/tls` includes it by default from Go 1.24; OpenSSL 3.5 (April 2025) offers X25519MLKEM768 and X25519 as its default key shares and adds ML-KEM, ML-DSA and SLH-DSA. age v1.3.0 and later support hybrid post-quantum recipients.

**The timeline.** NIST IR 8547, final as of October 27, 2026, says NIST "will deprecate quantum-vulnerable public-key cryptography after 2030 and disallow its use under NIST standards and guidelines after 2035," with tables covering RSA, ECDSA, EdDSA, and finite-field and elliptic-curve Diffie-Hellman. It also notes that federal high-value and high-impact systems must adopt post-quantum key establishment by December 31, 2030 and signatures by December 31, 2031. Those dates bind US federal systems and anyone selling to them; for everyone else they're the clearest signal of when customers and auditors will start asking.

My default for a product team today:

1. **Inventory where cryptography is used:** TLS endpoints (yours and the ones you call), certificates, KMS keys, signing keys, token signing, stored ciphertext and the libraries behind each. This is crypto agility in practice: you can only swap an algorithm you can find, and only easily where the algorithm is a configuration value, not a constant compiled into three services.
2. **Turn on hybrid key exchange wherever your edge, load balancer or runtime supports it.** At the CDN it's often already on; at the origin it's a library upgrade (OpenSSL 3.5, Go 1.24) plus the group list above. Check that middleboxes and older clients tolerate the larger key share before enforcing anything.
3. **Track library and provider support for ML-DSA,** without rushing signatures. Private CAs are starting to offer it (AWS Private CA lists ML-DSA-44, 65 and 87 among its key algorithms), which makes internal PKI the place to test post-quantum certificates first.
4. **Prioritize by data lifetime.** Data that must stay confidential for ten years or more is where harvest-now risk is real today; a session cookie isn't.

## Checklist

- **No custom cryptography:** platform encryption or a high-level library API; code review flags raw primitives, hand-picked nonces and disabled certificate checks.
- **TLS 1.2 minimum, 1.3 preferred,** the intermediate profile generated rather than hand-written, HSTS on.
- **Every hop encrypted and verified,** including edge to origin and load balancer to service where data warrants it.
- **Every certificate automated** with ACME or a managed platform, renewal driven by ARI or a fraction of the lifetime, ready for 47 days.
- **Expiry monitored on the certificate actually served,** with an inventory cross-checked against Certificate Transparency logs.
- **CAA records** naming your CAs, and a second CA tested.
- **An internal CA from a managed service** for mTLS and private names, with short-lived certificates and the root in an HSM.
- **Retired algorithms found and removed:** TLS 1.0 and 1.1, 3DES, RC4, MD5, SHA-1 signatures, RSA under 2048 bits.
- **Keys in a KMS,** one purpose each, with key IDs stored beside every ciphertext and administration separated from use.
- **A cryptography inventory** and hybrid X25519MLKEM768 key exchange enabled wherever the stack supports it.

## References

**Specifications**

- [RFC 9325: Recommendations for Secure Use of TLS and DTLS](https://www.rfc-editor.org/rfc/rfc9325), BCP 195: TLS 1.2 required, TLS 1.3 preferred, forward secrecy and AEAD suites
- [RFC 8996: Deprecating TLS 1.0 and TLS 1.1](https://www.rfc-editor.org/rfc/rfc8996), the formal deprecation of TLS 1.0, TLS 1.1 and DTLS 1.0
- [RFC 7465: Prohibiting RC4 Cipher Suites](https://www.rfc-editor.org/rfc/rfc7465), clients and servers must not negotiate RC4
- [RFC 6151: Updated Security Considerations for MD5 and HMAC-MD5](https://www.rfc-editor.org/rfc/rfc6151), MD5 unacceptable where collision resistance is required
- [RFC 8439: ChaCha20 and Poly1305 for IETF Protocols](https://www.rfc-editor.org/rfc/rfc8439), the ChaCha20-Poly1305 AEAD
- [RFC 10024: Post-Quantum Traditional (PQ/T) Hybrid Key Agreement Mechanisms for TLS 1.3](https://www.rfc-editor.org/rfc/rfc10024.html), X25519MLKEM768 and the other hybrid groups, August 2026
- [CA/Browser Forum: Ballot SC-081v3](https://cabforum.org/2025/04/11/ballot-sc081v3-introduce-schedule-of-reducing-validity-and-data-reuse-periods/), the schedule from 398 to 47 days and validation reuse down to 10 days
- [CA/Browser Forum: Baseline Requirements](https://github.com/cabforum/servercert/blob/main/docs/BR.md), the Relevant Dates steps for 15 Mar 2026, 2027 and 2029

**NIST**

- [NIST SP 800-131A Rev. 2](https://doi.org/10.6028/NIST.SP.800-131Ar2), TDEA, key length and SHA-1 transitions
- [NIST SP 800-131A Rev. 3 (initial public draft)](https://csrc.nist.gov/pubs/sp/800/131/a/r3/ipd), proposed retirement of ECB, DSA signature generation and SHA-1, and the move to 128-bit strength
- [NIST IR 8547: Transition to Post-Quantum Cryptography Standards](https://csrc.nist.gov/pubs/ir/8547/final), final October 2026: deprecation after 2030 and disallowance after 2035, federal deadlines, harvest now decrypt later, SHA-1 status
- [NIST: Post-quantum cryptography FIPS approved](https://csrc.nist.gov/news/2024/postquantum-cryptography-fips-approved), FIPS 203, 204 and 205, August 13, 2024

**TLS configuration**

- [TLSRef: Server Side TLS](https://docs.tlsref.org/server-side-tls.html), version 6.0 modern and intermediate profiles, groups, certificate types, HSTS, the old profile removed
- [TLSRef Configurator](https://configurator.tlsref.org/), profile descriptions and generated server configurations
- [Mozilla: server-side TLS has moved](https://mozilla.github.io/server-side-tls/), the guidelines moved to a community working group outside Mozilla
- [Mozilla SSL Config Generator](https://ssl-config.mozilla.org/), the generator moved to the TLSRef Configurator
- [Go: crypto/tls](https://pkg.go.dev/crypto/tls), TLS 1.2 default minimum, X25519MLKEM768 by default from Go 1.24
- [OpenSSL 3.5 release notes](https://openssl-library.org/news/openssl-3.5-notes/), ML-KEM, ML-DSA and SLH-DSA, and X25519MLKEM768 in the default key shares

**Certificates and PKI**

- [Let's Encrypt: Decreasing certificate lifetimes to 45 days](https://letsencrypt.org/2025/12/02/from-90-to-45), the 2027 and 2028 dates, ARI and the two-thirds renewal guideline
- [Chrome Certificate Transparency Policy](https://googlechrome.github.io/CertificateTransparency/ct_policy.html), publicly trusted certificates must be CT compliant
- [AWS Private CA: What is AWS Private CA?](https://docs.aws.amazon.com/privateca/latest/userguide/PcaWelcome.html), private hierarchies and supported algorithms including ML-DSA
- [AWS Private CA: CA modes](https://docs.aws.amazon.com/privateca/latest/userguide/short-lived-certificates.html), seven-day short-lived certificate mode without revocation
- [Google Cloud Certificate Authority Service](https://docs.cloud.google.com/certificate-authority-service/docs/ca-service-overview), managed private CAs
- [step-ca](https://smallstep.com/docs/step-ca/), open-source online CA with ACME and short-lived certificates

**Libraries**

- [libsodium](https://libsodium.gitbook.io/doc), design choices emphasizing security and ease of use
- [Tink](https://developers.google.com/tink), multi-language, easy-to-use cryptographic APIs
- [age](https://github.com/FiloSottile/age), file encryption with no config options and post-quantum recipients from v1.3.0

**Post-quantum deployment**

- [Cloudflare: State of the post-quantum Internet in 2025](https://blog.cloudflare.com/pq-2025/), browser defaults, share of post-quantum traffic and origin support
- [Cloudflare: Post-quantum cryptography](https://developers.cloudflare.com/ssl/post-quantum-cryptography/), hybrid key agreement to visitors and origins, harvest now decrypt later
