# SquizyyClient

A free launcher and Fabric client for Minecraft: Java Edition 1.21.11. Not affiliated with Mojang or Microsoft.

## Sign-in and ownership

- Players sign in with their own Microsoft account on Microsoft's website (device code flow). The launcher never sees the password.
- The game only starts directly from this launcher if the account owns Minecraft: Java Edition. There is no offline or cracked mode.
- Only the refresh token is stored, encrypted on the player's computer. No data is sent to the developer.
- Game files are downloaded from Mojang's official servers, Fabric, Modrinth and GitHub.

## Features

Custom main menu, HUD (FPS, ping, CPS, keystrokes, armor, potions) with editor, crosshair editor, freelook, toggle sprint, cosmetic capes, music player, mod profiles.

## Ränge

OWNER, ADMIN, DEV, MOD, CREATOR, STREAMER, VIP, SQUIZYY+ und SPIELER (Standard). Vergeben werden sie in `ranks.json`, mit dem Minecraft-Namen:

```json
{
  "DeinName": "OWNER",
  "FreundName": "VIP"
}
```

Sichtbar über dem Kopf, in der Tab-Liste und im Hauptmenü, für alle mit SquizyyClient.

---

**Deutsch:** `SquizyyClient-Setup.exe` unter „Releases“ herunterladen und installieren. Die eigene Microsoft-Anmeldung funktioniert erst mit einer von Mojang freigeschalteten Client-ID. Bis dahin richtet „Spielen“ den offiziellen Minecraft Launcher ein.
