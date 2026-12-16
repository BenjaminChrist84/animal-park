# 0002. Fortschritt pro Avatar, Stufe pro Profil

Status: accepted

## Context
Ein Profil kann seinen Avatar wechseln. Damit stellt sich die Frage, ob gesammelte Sterne und Medaillen beim Kind bleiben oder am gewählten Avatar hängen. Gewünscht ist, dass ein Kind mit einem neuen Avatar wieder einen Grund hat, alles freizuspielen.

## Decision
**Sterne und Medaillen gehören zur Kombination aus Profil und Avatar.** Mit einem neuen Avatar beginnt ein Kind bei 0 Sternen. Wechselt es zu einem früheren Avatar zurück, sind dessen Sterne und Medaillen wieder da.

**Die Stufe gehört zum Profil**, und zwar pro Tier. Sie zeigt, was das Kind kann, und ändert sich mit dem Avatar nicht.

Abgelehnt haben wir:
- Gesamter Fortschritt pro Profil. Dann gäbe es keine Motivation, mit einem anderen Avatar weiterzuspielen.
- Auch die Stufe pro Avatar. Dann müsste ein Kind mit jedem neuen Avatar wieder die leichtesten Aufgaben lösen.

## Consequences
Ein Avatar-Wechsel ist ein neues Ziel, ohne dass das Kind unterfordert wird. Der Speicher braucht zwei getrennte Bereiche: die Stufe nach Profil und Tier, die Sterne nach Profil, Avatar und Tier. Für ein Kind kann es auf den ersten Blick überraschend sein, dass die Sterne „weg“ sind. Die Oberfläche sollte das beim Wechsel ankündigen.
