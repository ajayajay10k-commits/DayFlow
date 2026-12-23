# DayFlow Rewards

Rewards use an account ledger stored in MySQL. The additive migration creates
RewardAccount and RewardEntry without changing existing habit records.

## Earning

- Daily signed-in visit earns 5 points in the account timezone.
- Completed habits earn 10 points each, capped at 10 habits per day.
- Completing every scheduled habit earns 25 additional points per day.
- Login streak milestones earn 75 points at 7 days and 400 at 30 days.
- An invited user can apply one referral within seven days of account creation.
  After three distinct days with completed habits, the inviter earns 150 points
  and the invited user earns 50. The inviter earns another 50 when the friend
  reaches a seven-day login streak.

Earnings are recorded once per eligible activity. Habit earnings begin on the
day the rewards account is enrolled. Removing a completion later does not
reverse an already earned reward.

## Redemption

Themes, badges, frames and dashboard backgrounds equip immediately on purchase.
Login streak freezes are consumable and automatically bridge missed days when
enough freezes are available to preserve the streak. Rewards have no cash value.
Levels use lifetime earned points, regardless of spending.

## Deployment

Generate Prisma Client and apply the committed migration using
`npm run prisma:generate` and `npm run prisma:deploy` in the backend directory.
The existing Render build command includes both steps. Deploy the frontend
after the API and migration are available. Live database testing requires a
dedicated test database.
