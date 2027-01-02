# LVL CS2 release notes

## 3.30.3 · 2027-01-02

- Ready for the end of Premier Season 5 on 11 January. From the day after it, the Premier panel says only what still holds, and the Season 5 medal is one of the badges to collect in My Stats: in grey for players who do not have it.

## 3.30.2 · 2027-01-02

- The trophies of the CS2 Majors have their full picture in My Stats. They came as a small one before.
- “Quarterfinalist” under a badge is no longer broken in the middle of the word.

## 3.30.1 · 2027-01-02

- Found in a full review of the site, and fixed: a link with a slash too many (`lvlcs2.com//calculator/`) opened a page that did nothing, damaged saved data stopped the first page, and on the XP page the mark of your own week could stand a little off.
- My Stats reads more links: any page of a Steam profile (friends, inventory …), `lvlcs2.com/p/…`, and the profiles of csxp.gg and Leetify.
- Player names show signs like `&` and `<` as they were written, and a long name is no longer cut in the middle of an emoji.
- The pictures of the badges come straight from the site, so My Stats fills faster.
- “I claimed it” at level 40 can be undone.
- Planning by hours a day, the text and the button under it name the same time.
- The first page calls the ranks what the game calls them in your language.
- Better with the keyboard: nothing it reaches hides behind the bars at the top and the bottom, and it goes on from the profile that was found, from the section that opened and from the tour that ended. A new visitor on a computer can type the level at once.
- The server’s limit of questions a minute now counts a whole IPv6 network as one visitor.
- Corrected wording in Arabic, Spanish, Portuguese, Russian, Turkish, German and Polish. The coins carry the names the game gives them.
- New link previews and README pictures, and both READMEs say what the site does today.
- When csxp.gg brings a new level, the message names the level. It said “Current medal” instead.
- A match you removed stays removed when the list of matches fails to arrive once.
- A plan link with an average too small for its mode no longer stops the page.
- With an account linked, “Reset” keeps its level, medal and mission, and a friend’s plan link, an old code or an older file no longer puts another level into it.
- Undo brings back the moment the level counts from as well, so a match that arrives late is still counted.
- The first look of a week asks how much XP the week has before it says what a new match gave.
- A match played before the weekly reset but logged by hand after it is not counted twice.
- Removing an old match or taking a mission goal back no longer lowers a level that was typed in later.
- The week, the plan and the days left turn over by themselves when the page stays open past the reset or midnight.
- What comes in while the tab is in the background, or while a plan from a link is open, is no longer lost.
- A Premier win that arrives after a later match counts too.
- In the two weeks a year when the clocks in the United States change, the first and the last hour belong to the right week.

## 3.30.0 · 2027-01-01

- **New page: how much XP each mode gives**, at `lvlcs2.com/xp/`. One table with all modes: what each one pays, how long a match is, and the XP of a match and of a minute. Choose the stage of your week, from 4× to 0.175×, and every figure follows. Four short answers stand below it: XP after a loss, matches to a level, the weekly mission and why XP can stand still.
- With a linked account or logged matches, the page marks where your own week stands.
- It comes in all eight languages and is linked from the first page and from the mode comparison. Its figures are those of the calculator.

## 3.29.1 · 2027-01-01

- Fixed: with the calculator open in two tabs, a match logged in one was lost as soon as the other saved something. Now only the tab in use writes, and the other one takes over what has changed when you come back to it.
- Whoever has an own profile and looks for another player is asked which player is meant, no longer “Which one is you?”.

## 3.29.0 · 2027-01-01

- The 2026 season is over, so the calculator now plans the 2027 medal only: the switch between the two years is gone from the header, and the titles name 2027. Plans and matches saved for 2026 stay where they are. A link or a code with a 2026 plan says that the season is over.
- A match logged by hand in 2026 and removed in 2027 now gives its XP back.

## 3.28.2 · 2026-12-31

- The English pages name their main address in the file itself, as those of the other languages do, so search engines no longer need the script to see that a link with a plan in it is the same page.

## 3.28.1 · 2026-12-31

- The profile of another player no longer speaks to the visitor. “Medal you have”, “At your average”, and the hints to correct the level or to sign in at Leetify stand only where they are meant, and the note about the XP beside a match only where there is some.

## 3.28.0 · 2026-12-31

- **The week of every player, with or without Leetify.** In My Stats the bar of the week was counted from the matches of Leetify, so it was missing for everyone without an account there. Now it follows the readings of csxp.gg on every profile. What nobody can tell is said: a week csxp.gg has not read yet, and XP that can be of the week before.
- Fixed: a match logged by hand while a reading of csxp.gg was on its way counted twice. A goal marked by hand stays when an older reading comes in, and so does a level that was typed in shortly before the account was linked.
- When csxp.gg has read less XP than the matches in the log were estimated at, its figure counts.
- A plan keeps the fraction of an average match instead of cutting it off: at the usual average, plans in Rush, Retakes, Arms Race, Casual and Deathmatch get up to 1.6% shorter. Premier and Competitive stay the same.
- The result names the weekly mission it counts on, and the setup shows the XP of the week it starts from. A date that would take more than 24 hours a day is called out of reach, with the first one that works.
- Fixed in the tracker: “All modes” covered the modes above it on high screens, and numbers in the note under the matches stood in lines of their own.

## 3.27.0 · 2026-12-31

- **The week follows csxp.gg.** The XP of the week, and with it the multiplier, now grows as soon as csxp.gg has read a player’s level, without waiting for the match to reach Leetify. All modes are in it. When the match arrives, it takes the place of its XP and nothing is counted twice.
- The mission does not count towards XP Overload, so a goal marked in the tracker is taken off the week. If its XP is in the level already, marking it does not add it again, and neither does a match logged by hand.
- Only XP that is sure to be of this week is counted: when nobody read the level around the reset, the week begins with the first reading after it.

## 3.26.0 · 2026-12-31

- **The address of an open profile is its link.** While My Stats shows a player, the browser’s address bar holds `lvlcs2.com/p/<SteamID64>`: copy it, send it, and the same profile opens. Reloading keeps the profile. The other sections keep their usual addresses.
- Neither Cloudflare’s counter nor Google Analytics is told whose profile is open. The privacy policy says so.
- Fixed: turning Google Analytics off again now deletes its cookies, also those set by earlier versions, and Google gets the short address of the page as intended, without the season or anything else in it.
- The sources of a profile stand under “Data provided by”.

## 3.25.4 · 2026-12-31

- Leetify’s badge is back under the matches, where it says what comes from there, and smaller than before.

## 3.25.3 · 2026-12-31

- All sources of a profile stand in one place: Leetify’s badge and the link to the player there have moved up to csxp.gg and Steam.

## 3.25.2 · 2026-12-31

- Leetify is named once on a profile: by its own badge under the matches, with the link to the player there. The second mark, among the buttons at the top, is gone.

## 3.25.1 · 2026-12-30

- A game ban from another game is no longer shown in red. When a player has played on Valve’s servers or earned service medals since the last ban, it cannot be from CS, and the profile says so in grey with the number and the year. Without that proof the red line stays.

## 3.25.0 · 2026-12-30

- Medals, coins, pins and trophies of a player come from csxp.gg, like the level and the XP. They now show for players whose Steam inventory is hidden, too. The Steam inventory stands in for players csxp.gg does not know.
- Each has its own picture from the game: every tier of a service medal, every rating of a Premier medal, every colour of a coin.
- The profile says whether Steam has a game ban on record, beside the VAC ban.
- The privacy policy names both.

## 3.24.2 · 2026-12-30

- Leetify’s own badge, “Data provided by Leetify”, stands under the latest matches in place of the line of text, in its dark and its light form.

## 3.24.1 · 2026-12-30

- **The sources of a profile stand under it with their own marks:** csxp.gg, Leetify and Steam, each a button that opens the player there. The separate Steam button is gone.

## 3.24.0 · 2026-12-30

- **Level and XP come in by themselves.** For every player csxp.gg has read in the game, My Stats shows the level and XP it saw and when, with missions, Deathmatch and all other modes in them. With your account linked, the calculator, the tracker and the profile card take them over, and matches played after that are added on top.
- A level written down by hand still counts until a newer reading comes in, and is asked for only when there is none.
- My Stats shows the level of other players too, and every profile names csxp.gg as its source.

## 3.23.2 · 2026-12-30

- The mission of the week from 6 January 2027 is in place: win rounds in Competitive on Anubis. The page changes over by itself at the reset.

## 3.23.1 · 2026-12-30

- **A new service medal starts the level again at 1 in every section.** With your account linked, the calculator and the weekly tracker kept the level from before the medal and asked for far too little playtime. A line now says that the level has started again, and to write it down if you have played since.

## 3.23.0 · 2026-12-29

- **My Stats and the weekly tracker say how old the newest match is that has come in**, for example “Last match received: Office, 2 days ago”, so that a match still on its way is not taken for a lost one.
- Beside it stands what to do meanwhile: a match logged by hand the same day is not counted twice when it arrives.

## 3.22.1 · 2026-12-29

- **The Premier medal now moves exactly like the 2027 one:** it follows the hand at once, a hard throw spins it for several turns and ends on its front, and it sways and settles with the same weight. The button or a slow hand still turns it to its back.

## 3.22.0 · 2026-12-29

- **Weekly missions count for weeks you were away.** With your account linked, the goals your Premier, Competitive and Wingman matches reached are added when you come back, for up to eight weeks.
- A mission in a mode your account does not show, such as Deathmatch, now says so: press each goal once you reach it.

## 3.21.0 · 2026-12-28

- The Premier medal mirrors less light: softer steel and calmer glass, so that its colour and its shape are easier to see.
- **A bar stays empty until its 25 wins are there**, and is drawn then. The wins left still stand beside the medal.
- A completed bar has a quiet sound from the game: its ticker while the line is drawn and the ring of an XP milestone at its end, one step higher for every bar. The button beside the medal turns it off.

## 3.20.0 · 2026-12-28

- **The Premier Season 5 medal is made like the 2027 one:** a polished steel plate with a brushed dial, bars filled with coloured glass, and the number and the word as thick slabs whose edges mirror the colour below them. The outlines are still those of the game's own medal.
- **Its back is engraved** with the season, its first and last day, your bars and your name, in the language of the page. The button beside the medal turns it over, or turn it by hand: it rests on either side.
- It moves like something heavier: it follows the hand a little late, sways less, and a hard throw turns it round once.
- The medal is larger in its panel, and on phones as wide as the page. It is lighter to load as well, about 100 KB less.

## 3.19.1 · 2026-12-28

- The Premier season medal is back to its earlier look and motion, as in 3.18.0. The bars are still drawn with every 25th win.

## 3.19.0 · 2026-12-28

- **The Premier medal is a solid piece of metal now:** a framed plate with a deep floor, five bars cut like stones, and the number and the word as thick slabs with polished edges that throw real shadows. Its outlines are still those of the game's own medal.
- It moves like something heavy: it follows the hand a little late, hardly sways, and a hard throw turns it round once.
- The medal is larger in its panel and rests turned a little to the side, so its depth is seen at once.
- It is lighter to load: the shape is built in the browser instead of being downloaded, about 110 KB less.

## 3.18.0 · 2026-12-28

- **Every bar of the Premier medal is drawn:** with each 25th win the line runs up the medal with a glint on its tip. Bars you already have are drawn one after the other when the medal comes into view.
- A quiet ring marks a bar you complete yourself, one step higher for each. The button beside the medal turns it off. The page never makes a sound on its own.
- Typing the length of a match or your average no longer takes the fields away when the order of the modes changes.
- The first press on a button right after typing a figure always counts.
- When the year ends, a plan for 2026 gives way to 2027 by itself, and a season that is over shows no playtime for the modes.
- Browsers and search engines that ask for `favicon.ico` get one.

## 3.17.1 · 2026-12-28

- First page: the scoreboard, the player card and the notes under the 52 weeks stand in their places again. Names shared with My Stats and the picture tags had moved them.
- My Stats keeps its looks under names of its own, and a test stops two style sheets from sharing a name unnoticed.

## 3.17.0 · 2026-12-28

- **Your Premier season medal:** under the comparison of the modes stands the medal of Season Five, in 3D and in the game's own shape. It takes the colour of your highest CS Rating and fills a bar for every 25 wins. Drag it to turn it, or throw it.
- It says how many wins the next bar takes, how far the next colour is, and when the season ends (11 January 2027, with a link to Valve's announcement).
- With your account linked, Premier wins count by themselves. Rating and wins can be corrected by hand, and stay in your browser.

## 3.16.0 · 2026-12-28

- **What is missing, and how to bring it in:** when your Steam inventory is private or Leetify has no matches of yours, My Stats shows one clear step in that place, with a button to the right page. The step goes once the medals or matches are there.

## 3.15.2 · 2026-12-28

- **The right week for a match logged late:** a match played before the weekly reset and written down by hand after it counted for the new week. The tracker now finds it among the matches of your account and puts it back where it was played. Your level stays as it is.
- **No match twice:** when you log a match that already came in from your account, the tracker asks first.

## 3.15.1 · 2026-12-28

- **A calmer page under the hand:** pictures and buttons can no longer be dragged off the page, and the words of the first page are not marked while you turn the medal.

## 3.15.0 · 2026-12-28

- **One layout in every language:** choosing Arabic no longer turns the site round. Everything keeps its place and only the words change; Arabic lines still read from the right. The player card and the picture of a duel follow the same layout.
- **Every badge with its picture:** My Stats shows all medals, coins and pins there are to collect. The ones you do not hold stand in grey after yours, instead of a list of names. On a phone a long group is folded.
- **Remove my profile** is a small grey line at the end of the page now.

## 3.14.0 · 2026-12-27

- **Your progress, week by week:** the weekly tracker keeps the level each week ended on and shows it as a column in the colour of the medal you were working on. Pick a week to read its level and how much XP it added. It stays in your browser, and the backup file carries it.
- **A picture of the duel:** the comparison with another player can be copied, saved or shared as a square picture with both names, the score and every line.
- **Plan mark:** its words no longer stand on a multiplier when the week's share is small.
- The privacy policy names both.

## 3.13.0 · 2026-12-27

- **Everything opens in motion:** advanced settings, plan details, the list of modes and the badges you lack open and close smoothly, and pressing again half way turns them round. They all look the same now: a bar with its name, what it holds and an arrow.
- **Medals without numbers:** a line in the medal's own colour stands below each, as the game marks its items. The name above always says the medal you chose, also while the pointer passes over another.
- **A clean page for another player:** looking for someone else no longer leaves your badges below the search, and one press brings you back to your profile.
- **New matches arrive sooner:** browsers kept an old answer for up to four hours. It is now at most ten minutes old.

## 3.12.1 · 2026-12-27

- **A short failure at Steam no longer stops the sync:** the profile is asked for once more after a moment, so your level and matches still come in.

## 3.12.0 · 2026-12-27

- **One level everywhere:** once you name your own Steam profile, the calculator, the weekly tracker, My Stats and the card share one level, one XP and one week. Change it in one place and it changes in all.
- **Matches come in by themselves:** new Premier, Competitive and Wingman matches are added to the week and the level when the page opens, when you come back to it, and every ten minutes while it is open. A match you logged by hand is not counted twice.
- **The mission counts along:** rounds and wins of your matches tick off the weekly mission and add its XP.
- **Your own average:** the plan takes the rounds you win on average, until you type another number.

## 3.11.1 · 2026-12-27

- **My Stats no longer overlaps:** on tall screens the medal and the matches slid over the badges when scrolling down. They now stay above them.
- **Sections open at the top:** changing from one section to another no longer starts in the middle of the page.
- **Other players read as others:** their matches are no longer called yours, a private inventory no longer reads as “no medal”, and on phones their profile starts with what is known.
- **A slip can be taken back:** choosing another profile as yours, or removing it, offers “Undo”, so a level written down is not lost.
- **Your name on the card:** without a nickname, the card and the medal carry the name of your Steam profile.

## 3.11.0 · 2026-12-27

- **A short link to every profile:** “Share profile” gives an address like `lvlcs2.com/p/<SteamID64>`. It opens that player’s medals, badges and matches at once, and chat apps show the Steam name and picture.

## 3.10.0 · 2026-12-27

- **Your collection, counted:** every group of badges says how many you hold of how many there are, with a bar, and names the ones you do not hold.
- **Head to head:** open another player and compare them with your own profile on a scoreboard: rounds won, win rate, this week’s XP, XP Overload weeks and medals.
- **Saved players:** keep friends on your device and open their profile with one press.

## 3.9.0 · 2026-12-27

- **Every badge in its place:** My Stats sorts medals, Major and operation coins, trophies, pins, map coins and badges into groups with a count for each and one for all.
- **More about the account:** whether Steam lists a VAC ban, and how many weeks in a row it reached XP Overload, read from csxp.gg.
- **“This is my profile”:** choose your account once and your Steam picture stands in the header of every page and leads back to it. Other players can be looked at without losing your own level. The privacy policy says what is kept and asked for.
- **A slimmer week:** the weekly XP is one thin bar in My Stats and in the tracker, and the “drag to spin” hint no longer covers the level.
- **Fixed:** the sign of My Stats was missing on the first page.

## 3.8.0 · 2026-12-27

- **My Stats, as a beta:** find your Steam account by name, link or ID and see your medals, your latest matches and what each gave in XP this week. Write your level and XP down once, and your Premier, Competitive and Wingman matches are added by themselves. Missions and other modes are not seen, so compare with the game now and then. Matches come from Leetify. The privacy policy says what is asked for and kept.
- **One scroll:** the calculator and the tracker no longer scroll into empty space below the footer, and Advanced settings open in full instead of inside a small scrolling column. The medal and the mode comparison stay in view.

## 3.7.0 · 2026-12-27

- **A calmer calculator:** level and XP sit on one row, the weekly XP and the season line fold into “Plan details”, and the mode comparison starts with the four fastest modes. The main button starts the plan.
- **A calmer weekly tracker:** one form logs a match, with your average and a win one tap away. The plan’s progress sits beside this week’s XP, and the countdown is one short line. The day chart is gone: the match list already adds up each day.

## 3.6.3 · 2026-12-27

- **Weekly share in XP:** the weekly tracker counted every match of your mode as one of the plan’s matches, so a match with 1 round won moved it as much as a win. It now compares the XP you logged this week, from any mode, with the XP the plan needs, and says about how many average matches are left.
- The quick “+1 win” buttons say how many rounds won they add.

## 3.6.2 · 2026-12-26

- The footer no longer links to GitHub.

## 3.6.1 · 2026-12-26

- The support window opens [our guide on Steam](https://steamcommunity.com/sharedfiles/filedetails/?id=3863169750) instead of the list of all guides. The GitHub button is gone.

## 3.6.0 · 2026-12-24

- **A code for your plan:** Advanced settings show a code such as `LV01-…-…CS`. Copy it, paste it on another device, and your medal, goal, level, XP and mode are there. Codes keep working after every update, and a code with a typo is refused. Logged matches still travel in the file.

## 3.5.0 · 2026-12-24

- **Tidy addresses:** each language has its own place, such as [lvlcs2.com/ar/](https://lvlcs2.com/ar/) and [lvlcs2.com/ar/calculator/](https://lvlcs2.com/ar/calculator/). English stays at lvlcs2.com and lvlcs2.com/calculator/. The address shows the language you read in, and every earlier link moves on to its new address.

## 3.4.1 · 2026-12-24

- The privacy policy and the terms name an e-mail address for questions: info@lvlcs2.com.

## 3.4.0 · 2026-12-24

- **Privacy policy and terms of use:** two short pages in all eight languages, [privacy](https://lvlcs2.com/privacy/) and [terms](https://lvlcs2.com/terms/), linked at the bottom of both pages and from the cookie question.

## 3.3.0 · 2026-12-24

- **Easier to find in search:** each of the eight languages now has a page of its own for the Service Medal and for the calculator, such as [lvlcs2.com/ar.html](https://lvlcs2.com/ar.html), with its text, title and description already in the page. Before, a search engine read them in English, and the calculator nearly empty, until the scripts had run. Earlier addresses keep working.
- The address follows the language you pick, so a copied link opens in the same language.

## 3.2.3 · 2026-12-24

- **Profile card:** after you save or copy your card, a quiet line below it links to the support page. It never covers anything.

## 3.2.2 · 2026-12-24

- **Faster on phones and slow connections:** the Service Medal page starts with a third of the data it needed, the calculator with under two thirds. The medal keeps every detail: its shapes, light and movement are the same, only stored and drawn with less work. The page font comes in parts, so each language loads only its own letters, and the medal pictures have a lighter copy.
- **Smoother scrolling on phones:** the medal waits in its place in every section, turns once when you arrive, and rests when nothing moves.
- **On small phones** the play button stands in the header instead of covering the page, and prices, names and headings fit in all eight languages.
- **Opening a shared plan no longer replaces your own.** You see the shared one, and **Back to my plan** or a reload brings yours back, until you change something in it.
- **Weekly mission:** from 30 December, get eliminations in Deathmatch.
- An ad blocker, or a file that does not arrive, no longer holds the page back.

## 3.2.1 · 2026-12-24

- **Visits are counted again:** the security policy blocked Cloudflare's visit counter on every page, and the second address Google Analytics uses when its first one cannot be reached. The counter sets no cookies and stores nothing. Google Analytics still waits for **Allow**, and the cookie card now says both.

## 3.2.0 · 2026-12-22

- **Service Medal, a new first page:** what the medal is, what it adds to your account, what each of its six colours costs a day, the other medals you will see beside a name, and the way that takes the fewest hours. The 2027 medal goes through the page in 3D: it comes apart, builds up level by level, and turns in your hand. **Play the page** runs through it by itself. At the end it asks for your level, your XP and the rounds you win, and opens the calculator on your plan. In all eight languages.
- **The calculator** has its own address, [lvlcs2.com/calculator](https://lvlcs2.com/calculator/). Saved plans, plan links and old addresses keep working.
- **The 2027 medal in 3D** in the calculator too, with its own reflection on the floor. Turn it, throw it, and read its back.
- **30 minutes a match and no waiting time:** every plan starts from 8 rounds won and 30-minute matches in Premier and Competitive, and only the matches themselves count. The setting for minutes between matches is gone. All other modes follow in exact proportion, so rounding no longer decides their order.
- **Exact hours:** a plan that needs more than you can play is no longer turned away with "Too much for one day". You see its exact hours and decide for yourself.
- **Profile card:** much smaller, with the level, the date, the daily playtime and its mode, and the controls beside it.
- At level 40 with nothing left to play, the plan says **Ready to claim** and from which day, instead of a minute a day.
- The header fits its window in every language, the advice no longer covers the medal, and the sentence above the medal stays on one line.
- A language or season picked by hand now stays after a reload, also when the address names another one.

## 3.1.2 · 2026-12-22

- **Weekly mission:** the site can hold next week's mission and changes over at the reset by itself. Next, from 23 December: win rounds in Competitive on Office.

## 3.1.1 · 2026-12-22

- **Weekly mission:** the text follows the objective (rounds, matches or eliminations) and reads properly without a map. A mode name the site does not know is ignored, and no longer stops logged matches from being saved.
- Search engines now see each of the eight languages as a page of its own.
- The page font is a fifth smaller to download.

## 3.1.0 · 2026-12-21

- **Two questions first:** the first visit asks for your level and XP, so the plan fits you from the start. Language, season and theme can be changed while it is open, and it can be skipped.
- **Three-step guide:** a short tour of the medals, the answer and the tracker. It shows once, and **How it works** in the footer opens it again.
- **Light theme:** an off-white look with its own button. It opens from the button as a growing circle, and a light theme picked on the old site carries over.
- **Support the project:** the coffee button is back, with links to star the project, Steam guides and sharing.
- **Phones:** the settings sit right under the answer, buttons and sliders are larger, the mode table no longer runs its figures together, month names no longer overlap, and iPhones no longer zoom in when you pick a date.

## 3.0.0 · 2026-12-21

A new design for the whole site. The previous version stays in the `archive/classic-v2.4.3` branch.

- **Calculator:** pick the medal you have and the one you want, then a date or the hours you can play. The page shows the time a day, the medal date, matches and total playtime, with the medal in 3D.
- **Mode comparison:** all eight modes ranked by the daily time they need for your goal, with XP a minute and matches. Your rounds won (8 by default, about 50% wins), match length and minutes between matches change every row.
- **Weekly XP:** a bar for the 4×, 2×, 1× and 0.175× stages, where your plan stops each week, and a countdown to the weekly reset.
- **Weekly tracker:** log matches, follow this week's XP and the weekly mission, which now comes from `mission.json`.
- **Profile card:** Banner and Badge cards in high resolution. Copy the image, download a PNG or copy the text.
- **Your data:** plans, language and logged matches stay in your browser. Export and import them as a file under Advanced settings. Plans saved by the old site use another format and are not read: enter your level and medals once. The language you picked there carries over.
- Both seasons, 2026 and 2027, in eight languages. A first visit opens in the language you used before or the browser's language, with English as the fallback.
- Google Analytics stays optional and off until you pick Allow. A choice made on the old site still counts.
- Search tags, link previews, the sitemap and the 404 page carry over. Footer links to Discord, YouTube, Twitch and GitHub.

## 2.4.3 · 2026-12-19

- Move the optional cookie choices into a compact floating card and simplify the footer.

## 2.4.2 · 2026-12-19

- Make the optional analytics choice more prominent and easier to scan, with equal Allow and Decline buttons and expandable details.

## 2.4.1 · 2026-12-19

- Refresh the link preview image and label the site CS2 XP Calculator in tabs, social cards, and search metadata.

## 2.4.0 · 2026-12-18

- Offer optional Google Analytics on lvlcs2.com in all eight languages. Declining or changing your choice leaves your saved progress intact.
- Measure launch traffic from Steam, Discord, X and YouTube without forwarding calculator fields, arbitrary query parameters or match history.
- Add the public Search Console verification tag for the main site.

## 2.3.0 · 2026-12-18

- Save valid Simple Mode edits automatically and synchronize plans and match history across tabs for the same season.
- Keep the selected language on reload. New visitors see a supported browser language, with English as the fallback.
- Include both season and language in copied plan links.
- Add a square LVL CS2 icon and update the 2027 search and social previews.
- Add Steam guides, GitHub and sharing options to the support dialog.

## 2.2.0 · 2026-12-18

- Show the first active week’s play goal, XP Overload progress and projected medal dates in both Simple Mode and the full calculator.
- Share plans as a downloadable PNG summary card or plain text without exposing personal profile or match history data.
- Add German (`de`) and Polish (`pl`) translations across the calculator and 404 page, bringing total language support to 8 languages.
- Add quick round-win presets for Competitive and Premier modes in Simple Mode.
- Apply saved weekly match XP only to plans starting in the current week. Later weeks begin at 4× while keeping local weekly progress intact.
- Use local Calibri for Arabic text when available on the device, with bundled Noto Sans Arabic as a fallback.
- Verify the HTTPS redirect for `lvlcs2.com` in CI, expand Chrome UI smoke checks to all 8 languages, and add search indexing files (`robots.txt`, `sitemap.xml`) and GitHub issue templates.

## 2.1.2 · 2026-12-17

- Keep controls in place when switching languages and display playtime down to the minute.
- Light up the weekly badge at 11,166 match XP and show additional XP separately.
- Update navigation, translations, accessibility labels and error pages for lvlcs2.com.

- Plan a medal in Simple Mode and carry the selection into the full calculator.
- Toggle weekly missions, review the estimated credit and compare with match-only play.
- Keep local weekly XP and matches when importing another week’s backup.
- Add Spanish, Brazilian Portuguese and Russian. Improve mobile controls and add project contact links.

## 2.0.1 · 2026-12-17

- Display imported progress as plain text in the backup preview. Existing saves still work.
- Encode time labels consistently in Arabic, English and Turkish.
- [Report a security concern privately](https://github.com/MrM7md30/CS2-Medal-Calculator/security/advisories/new).
- Read the [Arabic guide](https://github.com/MrM7md30/CS2-Medal-Calculator/blob/main/README_AR.md) or [English guide](https://github.com/MrM7md30/CS2-Medal-Calculator/blob/main/README.md).

## 2.0.0 · 2026-12-17

- Plan for the 2027 Service Medal with all six new medal images. Switch back to 2026 at any time.
- Keep each season’s plan, match history and backups separate. Existing 2026 saves still work.
- Open the [Arabic player guide](README_AR.md) or [English walkthrough](README.md). Both use the same worked example.
- Add automated checks, a security reporting guide, a social preview and a multilingual 404 page.

## 1.3.0 · 2026-12-16

- Added an illustrated English guide, blue selection accents, revised Arabic wording and shorter export names.

## 1.2.1 · 2026-12-16

- Corrected Arabic dual forms for playtime and match estimates.

## 1.2.0 · 2026-12-16

- Added portable saves, expected levels, time breakdowns and fastest-mode comparisons.

## 1.1.0

- Added optional weekly announcements, a reset countdown and mobile improvements.

## 1.0.0

- Released the multilingual 2026 medal planner, XP estimator and match history.
