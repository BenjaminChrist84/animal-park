# 0002. Progress per avatar, difficulty step per profile

Status: accepted

## Context
A profile can switch its avatar. So the question is whether collected stars and medals stay with the child or belong to the chosen avatar. The wish is that a new avatar gives a child a reason to earn everything again.

## Decision
**Stars and medals belong to the pair of profile and avatar.** With a new avatar, a child starts at 0 stars. If it switches back to an earlier avatar, that avatar's stars and medals are there again.

**The difficulty step belongs to the profile**, one per animal. It shows what the child can do, and that does not change with the avatar.

We turned down:
- All progress per profile. Then there would be no reason to keep playing with another avatar.
- The difficulty step per avatar as well. Then a child would have to solve the easiest tasks again with every new avatar.

## Consequences
Switching avatars becomes a new goal without making the child bored. Storage needs two separate parts: the difficulty step by profile and animal, and the stars by profile, avatar and animal. At first glance a child may be surprised that the stars are "gone". The interface should say so when the avatar is switched.

## Addendum: opening stands counts all avatars

Challenge mode (see GLOSSARY.md) opens stands with stars. For that, **the stars of all the profile's avatars count together**, although stars and medals themselves stay per avatar. Otherwise a new avatar would close most stands again, and a young child would not understand why the island shrank. How many stands are open is computed from the stars every time (two plus one per two stars), never stored, so no stand closes again, not even when grown-ups switch challenge mode off and on in the parent area.

## Addendum: at most five stars per animal

**An avatar collects at most five stars per animal** (MEDAL_STARS, the medal). Otherwise a child could farm stars at one easy stand and open every stand in challenge mode without playing the others. A completed round with all five stars already earns praise instead of a star. Older data with more than five stars stays stored, but everything counts it as five: the result screen, the medal collection, the avatar chooser, the parent area, the profile card and the sum that opens stands. There is no migration. The medal is still earned exactly at the fifth star. With the limit, opening all 15 stands (26 stars) needs stars at six animals or more.

We turned down:
- No limit, as before: farming one stand opens the whole island.
- A limit on the stars that count for opening stands only: then the result screen would keep showing stars that open nothing, and the "1 of 5" row would grow past five.
