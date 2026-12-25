# Gifts for Dad

A Christmas present that lives on Dad's phone. He cashes in a gift, and you get an email.

## Put it live

1. **Email key.** Get a free key at https://web3forms.com with your own email address. It goes in `emailKey` in `data/vouchers.json`. The key is meant to be public; your address is not in this repository.
2. **Turn on the website.** Settings > Pages > Deploy from a branch > `main` and `/ (root)` > Save. On GitHub's free plan the repository has to be public first (Settings > General > Change visibility).
3. The app is at `https://YOUR-NAME.github.io/for-dad/`. Your page is the same address with `giver.html` on the end.
4. On your page, tap **Send me a test email** and check that it arrives.
5. Dad scans the square on his golden ticket, which holds the **private link**, and follows the steps to add the app to his Home screen. The present stays wrapped until he opens it from there.

## The locked letter

The letter in `data/vouchers.json` is scrambled. The private link is the app's address with `#k=` and a key on the end, and it only has to be opened once on each phone. Keep the link out of this repository. To change the letter, open the workshop on a phone that has used the private link. Everything else here is public.

The recording of the letter is `data/voice.bin`, locked with the same key. `voice.times` in `data/vouchers.json` says when each word is spoken. If you change the letter, the recording no longer matches: make a new one, or remove `voice` from `data/vouchers.json` so it isn't played. Never add the plain recording to this repository.

## The secret phrase

The email key is public, so anyone could send you a lookalike email. Real ones start with your secret phrase, which is `phrase` in `data/vouchers.json`, scrambled with the same key as the letter. Only phones that have used the private link can add it. Set or change it in the workshop, under **Emails to you**, and never type it into the file yourself.

## Change gifts

Use `giver.html`, or edit `data/vouchers.json` directly. `count` is the total you have ever given, so add to it to give more. Never change a gift's `id`, because that is how his phone remembers what he used.

## How the sneaky part works

From the month in `sneakyFrom`, leftover gifts use themselves, `leadDays` days before each month starts. With `2028-01` and 7 days, the first ones go on December 25, 2027, and gifts say "Use by December 24, 2027." A gift with no `autoMonths` goes one a month until they are gone. One with `autoMonths`, such as `[3, 6, 9, 12]`, goes one in each of those months. If he has already used some, the early months are skipped, so there is always one for the last month. His phone does the counting, so the app shows it, and emails you, the next time he opens it. It catches up on any months it missed. The calendar button on your page gives you the same dates without waiting for him.

To see it early, open the app with `?preview` on the end. Nothing is saved or emailed there.

## Reminders

A phone that says yes emails you a code. In **Settings > Secrets and variables > Actions**, save it as `DADS_PHONE` or `MY_PHONE`. Never put a code anywhere else: this repository is public. Every day, `.github/workflows/reminders.yml` checks the date. On the 1st, and `leadDays` days before the next 1st, it wakes up the phones, and each phone picks the words from the gifts it still has (`nudge.js`). In 2028 only the second one is left, on the day leftovers use themselves, and it says which gifts are being used for the month.

- **Try one now:** Actions > Reminders > Run workflow.
- **The words** are each gift's `nudges` in `data/vouchers.json`: a title and a line, taking turns. `dueFirst` marks the gift that is due on the 1st, which is rent.
- **If a phone can't be reached,** GitHub emails you that the run failed. The phone emails a new code by itself if its old one stops working.

## The hidden surprises

The house, umbrella, TV, phone, popcorn and parcel pictures each hide one. Santa, in the house, has to be found first, and finding all of them opens his scroll. The count follows the gift list, and a gift with any other picture doesn't count. The scenes are in `surprises.js` and `egg.js`.

## Versions

The edition, version and build number live in `version.js` and show at the bottom of Help. Raise `BUILD` by one with every update to the app, and add a line to `CHANGELOG.md`. Changing only the gift list needs no new build.

## Test

`npm test` checks the rules. The app is made for Android phones with Chrome. There is nothing to install or build.
