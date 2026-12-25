# Transactions - Complete Reference

## Basic Transaction

```typescript
import { and, eq, gte, sql } from 'drizzle-orm';

await db.transaction(async (tx) => {
  await tx.delete(posts).where(eq(posts.authorId, 1));
  await tx.delete(users).where(eq(users.id, 1));
});
```

## Transaction with Rollback

```typescript
await db.transaction(async (tx) => {
  // The conditional UPDATE prevents concurrent overdrafts
  const [debited] = await tx.update(accounts)
    .set({ balance: sql`${accounts.balance} - 100` })
    .where(and(eq(accounts.userId, 1), gte(accounts.balance, 100)))
    .returning();

  if (!debited) {
    tx.rollback(); // Throws exception and rolls back all changes
  }
});
```

## Transaction with Return Value

```typescript
const userId = await db.transaction(async (tx) => {
  const [user] = await tx.insert(users).values({ name: 'John', email: 'john@example.com' }).returning();
  await tx.insert(posts).values({ title: 'Hello', authorId: user.id });

  return user.id;
});
```

## Nested Transactions (Savepoints)

```typescript
await db.transaction(async (tx) => {
  await tx.insert(users).values({ name: 'John', email: 'john@example.com' });

  await tx.transaction(async (tx2) => {
    await tx2.insert(posts).values({ title: 'Hello', authorId: 1 });
  });
});
```

## Transfer Funds Example

This assumes `accounts.userId` is unique, so each update changes at most one row.

```typescript
async function transferFunds(fromId: number, toId: number, amount: number) {
  if (amount <= 0) throw new Error('Amount must be positive');

  await db.transaction(async (tx) => {
    // The conditional UPDATE prevents concurrent overdrafts
    const [debited] = await tx.update(accounts)
      .set({ balance: sql`${accounts.balance} - ${amount}` })
      .where(and(eq(accounts.userId, fromId), gte(accounts.balance, amount)))
      .returning();

    const [credited] = await tx.update(accounts)
      .set({ balance: sql`${accounts.balance} + ${amount}` })
      .where(eq(accounts.userId, toId))
      .returning();

    if (!debited || !credited) {
      tx.rollback(); // Rolls back all changes
    }
  });
}
```

## Transaction Error Handling

```typescript
try {
  await db.transaction(async (tx) => {
    // Transaction operations
    await tx.insert(users).values({ name: 'John', email: 'john@example.com' });
    // If any error occurs, automatic rollback
  });
} catch (error) {
  console.error('Transaction failed:', error);
}
```

## Transaction Isolation Levels

```typescript
await db.transaction(async (tx) => {
  // Operations
}, {
  isolationLevel: 'serializable', // or 'read committed', 'repeatable read'
});
```
