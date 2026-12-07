# Swiggy SplitSmart

A React and Vite prototype for collaborative food orders with individual carts, fair bill splitting, and simulated payment tracking.

## Run locally

```bash
npm install
npm run dev
```

Open the local URL printed by Vite. To create a production build, run `npm run build`.

## Using SplitSmart

1. Select **Create group**, give the order a name, and enter member names separated by commas or new lines.
2. Select a member, browse or search the menu, and add items to that member's cart. Use **Add someone** to grow the group.
3. Open **Bill split** to review each person's item total, proportional delivery and platform fees, discount, and payment status.
4. Select **Mark as paid** to simulate payment confirmation. No real payment is processed.

Groups, carts, and payment statuses are saved in the browser's local storage.
