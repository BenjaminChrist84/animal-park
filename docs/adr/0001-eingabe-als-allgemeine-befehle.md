# 0001. Eingabe als allgemeine Befehle

Status: accepted

## Context
Zum Start steuern die Kinder die App per Antippen oder Anklicken, am Tablet und am Laptop. Später sollen weitere Eingabearten dazukommen: Tastatur (WASD), Gamepad, Handgesten über die Kamera und Sprache über das Mikrofon. Außerdem wird es sehr unterschiedliche Mini-Spiele geben: Quiz, Vier gewinnt gegen ein Tier, Labyrinthe.

## Decision
Eine eigene Eingabeschicht übersetzt jedes Eingabegerät in wenige allgemeine Befehle: **Richtung**, **Auswählen**, **Bestätigen** und **Zurück**. Die Spielfigur und die Mini-Spiele kennen nur diese Befehle und deuten sie selbst. Beim Vier gewinnt heißt „Auswählen“ zum Beispiel „Spalte wählen“. Kein Mini-Spiel wertet Touch, Tastatur oder Gamepad direkt aus.

Abgelehnt haben wir:
- Jedes Mini-Spiel wertet die Eingabe selbst aus. Das wäre zu Beginn einfacher, aber jede neue Eingabeart müsste dann in jedes Mini-Spiel einzeln eingebaut werden.
- Nur ein Befehl wie „Antwort gewählt“. Das reicht für ein Quiz, aber nicht für Labyrinthe oder Brettspiele.

## Consequences
Eine neue Eingabeart braucht nur einen neuen Übersetzer, Mini-Spiele bleiben unverändert. Dafür muss jedes Mini-Spiel mit den vier allgemeinen Befehlen auskommen. Eingaben, die nicht in dieses Schema passen, zum Beispiel freies Zeichnen, würden eine Erweiterung der Schicht erfordern.
