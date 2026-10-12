# Desktop local network privacy

## Rules and ownership

The macOS application bundle declares `NSLocalNetworkUsageDescription` for SSH
connections and Docker connections that use a network daemon or context. The same
description covers container access performed by children of the window-scoped
Host. Unix-socket Docker connections do not require a separate network permission.

The desktop packaging scripts own the declaration. macOS owns permission state;
the application must not reset permissions, bypass consent, or infer a denial
solely from `EHOSTUNREACH`. That error can also indicate an unreachable host.
Development, Preview, and production bundles keep their existing identities.

The development copy must bind its code-signing identifier to its application
bundle ID. Merely changing `CFBundleIdentifier` leaves raw Electron signed as
`Electron`, which can disagree with macOS's application permission record. Local
development uses an ad hoc signature; release signing keeps its current policy.

```mermaid
sequenceDiagram
    participant User
    participant Main
    participant Host as Window Local Host
    participant OS as macOS
    participant Remote as SSH / Docker daemon
    User->>Main: Connect using the remote wizard
    Main->>Host: Existing remote connection request
    Host->>OS: Open network connection / spawn Docker CLI
    OS->>User: Request local network permission when needed
    OS->>Remote: Allow connection after permission is granted
    Remote-->>Host: Connection result
    Host-->>Main: Existing progress / result
```

## Interfaces and migration

The development bundle preparation updates the declaration on every invocation,
including cached copies, without modifying the original Electron installation.
After modifying the plist or icon, preparation signs only the development copy
with `dev.mycode.app.development`. An unchanged cached copy is reused without
re-signing. The cache stamp is written only after signing succeeds; a signing
failure rejects preparation and leaves no successful cache stamp. Incrementing
the bundle layout version migrates previously unsigned development copies.
The release builder includes the declaration before code signing. Connection
protocols, state owners, leases, desktop continuous delivery, and mobile replayable
delivery retain their current contracts.

Existing denied permissions still require the user to grant access in System
Settings. Metadata changes take effect after restarting the application.

## Acceptance

- A new development bundle contains a nonempty local network usage description
  mentioning both SSH and Docker.
- A cached development bundle missing the declaration receives it without copying
  Electron again; repeated preparation does not duplicate the key.
- Existing stale descriptions are updated, and the source Electron plist is unchanged.
- A fresh copy is signed after its icon and plist updates; unchanged cached copies
  are not re-signed. Updating either resource re-signs the copy.
- A failed signature is not cached and must be retried on the next preparation.
- The release builder declares the same SSH and Docker purpose for its product name.
- With local network access allowed, SSH TCP and network Docker daemon access can
  proceed through the existing window Host. A stopped daemon, unreachable target,
  or denied permission remains an explicit connection failure.
