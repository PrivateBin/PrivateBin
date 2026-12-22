# Release

## Overview of Supply-Chain Security

As of the PrivateBin 1.0 release we [cryptographically sign](https://git-scm.com/book/uz/v2/Git-Tools-Signing-Your-Work) our git commits and tags, so that you can verify we actually developed the software. Later, we also [started signing the release archives on GitHub](https://github.com/PrivateBin/PrivateBin/issues/219) and retroactively signed all releases from 1.0 forward.

The [release workflow](/.github/workflows/release.yml) downloads both source archives for the release tag and uses `actions/attest@v4` to record their digests in a signed [GitHub artifact attestation](https://docs.github.com/en/actions/concepts/security/artifact-attestations). GitHub hosts the attestation. Verifying it ties the downloaded bytes to the workflow and tag. This inline step alone does not establish the build isolation required for [SLSA Build Level 3](https://slsa.dev/spec/v1.0/levels#build-l3).

## Reproducible builds

All releases `.tar.gz` and `.zip` archives since 1.0 come with corresponding `.asc` signatures that can be used to confirm the authenticity of the fact that the release has been issued by a PrivateBin maintainer.

This uses traditional [PGP](https://en.wikipedia.org/wiki/Pretty_Good_Privacy) signatures.

## Verification

You can use the gpg signatures for verifying the reproducibility and that a maintainer in posession with that PGP private key created the release with that content:

```
$ gpg2 --verify 1.6.2.tar.gz.asc
gpg: assuming signed data in '1.6.2.tar.gz'
gpg: Signature made Fri Dec 15 06:21:08 2023 UTC
gpg:                using RSA key 28CA7C964938EA5C1481D42AE11B7950E9E183DB
gpg: Good signature from "PrivateBin release (solely used for signing releases)" [unknown]
gpg: WARNING: This key is not certified with a trusted signature!
gpg:          There is no indication that the signature belongs to the owner.
Primary key fingerprint: 28CA 7C96 4938 EA5C 1481  D42A E11B 7950 E9E1 83DB
```

For a more step-by-step guide in detail [see this FAQ](https://github.com/PrivateBin/PrivateBin/wiki/FAQ#how-can-i-securely-clonedownload-your-project).

### GitHub artifact attestations

Download both source archives and run this test with the [GitHub CLI](https://cli.github.com/manual/gh_attestation_verify). Set `tag` to the release tag and adjust the filenames if needed. Both commands must succeed.

```sh
tag='<release-tag>'
gh attestation verify "$tag.tar.gz" --repo PrivateBin/PrivateBin \
  --signer-workflow PrivateBin/PrivateBin/.github/workflows/release.yml --source-ref "refs/tags/$tag"
gh attestation verify "$tag.zip" --repo PrivateBin/PrivateBin \
  --signer-workflow PrivateBin/PrivateBin/.github/workflows/release.yml --source-ref "refs/tags/$tag"
```

To test that verification rejects modified content, run the following after both checks pass. The final command should fail because the modified copy has a different digest.

```sh
(
  set -e
  copy=$(mktemp)
  trap 'rm -f "$copy"' EXIT
  cp "$tag.zip" "$copy"
  printf x >> "$copy"
  gh attestation verify "$copy" --repo PrivateBin/PrivateBin
)
```

### Historical releases

Starting with [release 1.6.2](https://github.com/PrivateBin/PrivateBin/releases/tag/1.6.2), the previous SLSA generator attached a downloadable in-toto manifest to each release. For releases with this manifest, use the [SLSA verifier](https://github.com/slsa-framework/slsa-verifier?tab=readme-ov-file#verification-for-github-builders).

## Release process

The release process is outlined in the [release checklist](https://github.com/PrivateBin/PrivateBin/wiki/Release-Checklist). The key manual steps are performed using a [Makefile](https://github.com/PrivateBin/PrivateBin/blob/master/Makefile#L31-L43) and using a [shell script](https://github.com/rugk/gittools/blob/master/signrelease.sh).
