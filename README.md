# Backend Ledger System

একটি **secure banking/ledger backend system**, যেখানে user account, balance, debit/credit ledger, transaction এবং authentication পরিচালনা করা হয়।

এই project-এর মূল লক্ষ্য হলো এমন একটি backend তৈরি করা যেখানে financial transaction-এর ক্ষেত্রে **data consistency, atomicity, duplicate transaction prevention এবং proper audit trail** বজায় থাকে।

---

## Project Architecture

```text
Client
  │
  ▼
Express API
  │
  ├── Auth Middleware
  │      ├── JWT Verification
  │      ├── Token Blacklist Check
  │      └── req.user
  │
  ▼
Controller / Business Logic
  │
  ├── User
  ├── Account
  └── Transaction
          │
          ├── Transaction Record
          ├── Debit Ledger
          └── Credit Ledger
                  │
                  ▼
               MongoDB
```

---

# 1. User

প্রথমে system-এ একজন user থাকবে।

একজন user-এর সাথে একটি বা একাধিক account থাকতে পারে।

উদাহরণ:

```text
User
 ├── name
 ├── email
 └── password

        │
        ▼

Account
 ├── user
 ├── accountNumber
 └── status
```

User মূলত account-এর owner।

---

# 2. Account

`Account` হচ্ছে financial identity যেখানে টাকা রাখা হয়।

একটি account-এর সাথে user-এর relation থাকে।

উদাহরণ:

```js
{
    user: userId,
    status: "ACTIVE"
}
```

এখানে:

* `user` → কোন user account-এর owner
* `status` → account active কিনা

Account-এর balance সরাসরি database field হিসেবে রাখা না হয়ে **ledger থেকে calculate করা** যায়।

এটি গুরুত্বপূর্ণ, কারণ ledger হচ্ছে transaction-এর মূল financial record।

---

# 3. Ledger কী?

Ledger হলো account-এর সমস্ত financial movement-এর record।

ধরো:

```text
Account A

+1000 CREDIT
-300  DEBIT
+500  CREDIT
-200  DEBIT
```

তাহলে ledger-এর মাধ্যমে account-এর balance calculate করা যাবে।

```text
Total Credit = 1500
Total Debit  = 500

Balance = 1500 - 500

Balance = 1000
```

অর্থাৎ:

```text
Balance = Total Credit - Total Debit
```

---

# 4. Debit এবং Credit

এই project-এ সহজভাবে:

### CREDIT

Account-এ টাকা আসলে:

```text
CREDIT
```

উদাহরণ:

```text
Account A receives ৳1000

CREDIT = 1000
```

### DEBIT

Account থেকে টাকা বের হলে:

```text
DEBIT
```

উদাহরণ:

```text
Account A sends ৳300

DEBIT = 300
```

তাই:

```text
Balance = Credit - Debit
```

---

# 5. Balance Calculation

Account schema-তে `getBalance()` method ব্যবহার করে ledger থেকে balance বের করা যায়।

Conceptually:

```js
accountSchema.methods.getBalance = async function () {

    const balanceData = await ledgerModel.aggregate([
        {
            $match: {
                account: this._id
            }
        },
        {
            $group: {
                _id: null,

                totalDebit: {
                    $sum: {
                        $cond: [
                            { $eq: ["$type", "DEBIT"] },
                            "$amount",
                            0
                        ]
                    }
                },

                totalCredit: {
                    $sum: {
                        $cond: [
                            { $eq: ["$type", "CREDIT"] },
                            "$amount",
                            0
                        ]
                    }
                }
            }
        }
    ]);

    return balanceData[0]
        ? balanceData[0].totalCredit -
          balanceData[0].totalDebit
        : 0;
};
```

---

## এই aggregation কী করছে?

### Step 1: `$match`

```js
{
    $match: {
        account: this._id
    }
}
```

শুধু current account-এর ledger entries নেওয়া হচ্ছে।

```text
Account A
 ├── CREDIT 1000
 ├── DEBIT 300
 └── CREDIT 500

Account B
 ├── CREDIT 5000
```

Account A-এর balance calculate করলে Account B-এর data নেওয়া হবে না।

---

### Step 2: `$group`

তারপর সব ledger entry একসাথে group করা হয়।

```text
totalCredit
totalDebit
```

---

### Step 3: `$cond`

```js
$cond: [
    { $eq: ["$type", "DEBIT"] },
    "$amount",
    0
]
```

এর অর্থ:

```text
যদি type = DEBIT
    amount যোগ করো
না হলে
    0 যোগ করো
```

একইভাবে CREDIT-এর total বের করা হয়।

---

### Step 4: Final Balance

```text
Balance = totalCredit - totalDebit
```

যদি কোনো ledger না থাকে:

```text
Balance = 0
```

---

# 6. কেন Balance সরাসরি Store না করে Ledger থেকে Calculate করা হচ্ছে?

ধরো database-এ শুধু:

```js
balance: 1000
```

রাখলাম।

তারপর transaction হলো:

```text
-300
```

কোনো bug-এর কারণে balance update না হলে database বলবে:

```text
1000
```

কিন্তু বাস্তবে balance:

```text
700
```

Ledger-based approach-এ:

```text
CREDIT 1000
DEBIT  300
```

থাকবে।

তাই:

```text
1000 - 300 = 700
```

Ledger একটি **audit trail** হিসেবেও কাজ করে।

---

# 7. Authentication

User authentication-এর জন্য JWT ব্যবহার করা হয়েছে।

Login করার পর server একটি JWT token তৈরি করে।

```text
Login
  │
  ▼
JWT Token
  │
  ▼
Client
```

পরবর্তীতে client protected API request করার সময় token পাঠায়।

---

# 8. Auth Middleware

Protected route-এ যাওয়ার আগে authentication middleware চলে।

Basic flow:

```text
Request
   │
   ▼
Token আছে?
   │
   ├── NO ──► 401 Unauthorized
   │
   ▼
Blacklist check
   │
   ├── Blacklisted ──► 401
   │
   ▼
JWT Verify
   │
   ├── Invalid ──► 401
   │
   ▼
Find User
   │
   ▼
req.user = user
   │
   ▼
next()
```

---

# 9. `req.user` কেন ব্যবহার করা হয়?

Middleware authentication সফল হওয়ার পর:

```js
req.user = user;
```

করা হয়।

এর ফলে পরবর্তী controller-এ:

```js
const user = req.user;
```

দিয়ে authenticated user পাওয়া যায়।

এটি গুরুত্বপূর্ণ কারণ controller-কে প্রতিবার token decode করতে হচ্ছে না।

---

# 10. JWT Blacklist

Logout করার সময় শুধু client-side token delete করলে সবসময় যথেষ্ট নয়।

কারণ JWT সাধারণত stateless।

তাই logout করার সময় token blacklist collection-এ রাখা যায়।

```text
Logout
  │
  ▼
Token
  │
  ▼
Blacklist Collection
```

পরবর্তীতে middleware token পাওয়ার পর:

```js
const blacklistedToken =
    await blackListModel.findOne({ token });
```

দিয়ে check করে।

যদি token blacklist-এ থাকে:

```text
401 Unauthorized
```

---

# 11. TTL Index এবং Token Expiration

Blacklist collection-এ `createdAt` field-এর উপর TTL index ব্যবহার করা যায়।

```js
blackListSchema.index(
    { createdAt: 1 },
    {
        expireAfterSeconds: 60 * 60 * 24 * 3
    }
);
```

এর অর্থ token blacklist-এ permanent থাকবে না।

প্রায় 3 দিন পরে MongoDB সেই document automatically remove করতে পারবে।

এতে blacklist collection অপ্রয়োজনীয়ভাবে বড় হতে থাকে না।

---

# 12. Transaction কী?

Banking system-এ transaction বলতে এক account থেকে অন্য account-এ টাকা transfer বোঝানো হচ্ছে।

উদাহরণ:

```text
Account A
   │
   │ ৳500
   ▼
Account B
```

এখানে দুটি গুরুত্বপূর্ণ ledger operation আছে:

```text
Account A → DEBIT 500
Account B → CREDIT 500
```

---

# 13. Problem Without Database Transaction

ধরো:

```text
A থেকে 500 DEBIT হলো
       ↓
B-তে CREDIT করার সময় error হলো
```

তাহলে:

```text
A = -500
B = টাকা পেল না
```

এটি financial system-এর জন্য ভয়ংকর inconsistency।

তাই transaction ব্যবহার করা হয়।

---

# 14. MongoDB Transaction

MongoDB session-এর মাধ্যমে transaction শুরু করা যায়:

```js
const session = await mongoose.startSession();

session.startTransaction();
```

তারপর transaction-এর ভিতরের operations একই session ব্যবহার করে করা হয়।

Concept:

```text
START TRANSACTION
       │
       ├── Create Transaction
       ├── Create Debit Ledger
       ├── Create Credit Ledger
       ├── Update Transaction
       │
       ▼
COMMIT
```

সব operation সফল হলে:

```js
await session.commitTransaction();
```

---

# 15. Rollback

যদি মাঝখানে কোনো error হয়:

```js
await session.abortTransaction();
```

তাহলে transaction-এর ভিতরের changes rollback করা হয়।

অর্থাৎ:

```text
Debit সফল
Credit failed

       ↓

ROLLBACK

       ↓

Debit-ও থাকবে না
```

এটাই transaction-এর অন্যতম গুরুত্বপূর্ণ সুবিধা।

---

# 16. Transaction Status

Transaction-এর জন্য status রাখা হয়েছে:

```text
PENDING
COMPLETED
```

Flow:

```text
Transaction Created
        │
        ▼
     PENDING
        │
        ├── Debit
        │
        ├── Credit
        │
        ▼
    COMPLETED
```

যতক্ষণ transaction সম্পূর্ণ হয়নি, ততক্ষণ:

```text
PENDING
```

থাকে।

সব operation সফল হলে:

```text
COMPLETED
```

হয়।

---

# 17. Idempotency Key

Financial API-তে একটি গুরুত্বপূর্ণ concept হলো:

```text
Idempotency Key
```

ধরো user একবার:

```text
Send ৳1000
```

করল।

Network problem-এর কারণে frontend বুঝতে পারল না request সফল হয়েছে কিনা।

তাই frontend আবার একই request পাঠাল।

তখন:

```text
Request 1 → ৳1000 transfer
Request 2 → ৳1000 transfer
```

হয়ে যেতে পারে।

ফলে user-এর কাছ থেকে ভুলভাবে:

```text
৳2000
```

transfer হয়ে যেতে পারে।

এটি prevent করার জন্য idempotency key ব্যবহার করা হয়।

---

# 18. Idempotency Key কীভাবে কাজ করে?

একটি transaction request-এর সাথে unique key পাঠানো হয়।

উদাহরণ:

```text
idempotencyKey =
"550e8400-e29b-41d4-a716-446655440000"
```

Server transaction create করার আগে check করতে পারে:

```text
এই key দিয়ে transaction আগে হয়েছে?
        │
        ├── YES → পুরোনো transaction return
        │
        └── NO  → নতুন transaction create
```

তাই একই request retry হলেও duplicate transaction তৈরি হবে না।

---

# 19. Idempotency Key কোথা থেকে আসা উচিত?

সাধারণভাবে idempotency key **client/request initiator** থেকে আসা ভালো।

উদাহরণ:

```text
Frontend
   │
   │ idempotencyKey
   ▼
Backend
```

Backend সেই key database-এ store করে এবং unique constraint দিয়ে duplicate request prevent করতে পারে।

তবে backend-generated transaction ID এবং client-provided idempotency key এক জিনিস নয়।

```text
transactionId
    ≠
idempotencyKey
```

`transactionId` transaction-কে identify করে।

`idempotencyKey` একই operation-এর retry identify করে।

---

# 20. Transaction Model

একটি transaction record conceptually এমন হতে পারে:

```js
{
    fromAccount,
    toAccount,
    amount,
    idempotencyKey,
    status
}
```

যেখানে:

### `fromAccount`

যে account থেকে টাকা যাবে।

### `toAccount`

যে account টাকা পাবে।

### `amount`

কত টাকা transfer হবে।

### `idempotencyKey`

Duplicate request prevent করার identifier।

### `status`

Transaction-এর বর্তমান অবস্থান।

---

# 21. Complete Money Transfer Flow

পুরো transaction flow:

```text
Client
  │
  ▼
Authentication
  │
  ▼
Validate Request
  │
  ├── fromAccount valid?
  ├── toAccount valid?
  ├── amount valid?
  └── idempotencyKey valid?
  │
  ▼
Check Existing Transaction
  │
  ├── Exists → Return Existing Transaction
  │
  ▼
Start MongoDB Transaction
  │
  ▼
Create Transaction
Status = PENDING
  │
  ▼
Check Sender Balance
  │
  ├── Insufficient → Abort
  │
  ▼
Create DEBIT Ledger
  │
  ▼
Create CREDIT Ledger
  │
  ▼
Update Transaction
Status = COMPLETED
  │
  ▼
Commit Transaction
  │
  ▼
Response
```

---

# 22. Important Concept: Ledger vs Transaction

এই দুটিকে একই জিনিস ভাবা ঠিক নয়।

### Transaction

একটি financial operation-এর overall record।

```text
A → B
৳500
```

### Ledger

এই operation-এর accounting entries।

```text
A → DEBIT 500
B → CREDIT 500
```

সহজভাবে:

```text
Transaction
     │
     ├── Debit Ledger
     └── Credit Ledger
```

---

# 23. Data Consistency

Banking system-এ সবচেয়ে গুরুত্বপূর্ণ বিষয়গুলোর একটি হলো:

```text
Consistency
```

ধরো:

```text
A = ৳5000
B = ৳1000
```

A থেকে ৳500 transfer হলে:

```text
A = ৳4500
B = ৳1500
```

মোট টাকা আগে:

```text
5000 + 1000 = 6000
```

পরে:

```text
4500 + 1500 = 6000
```

অর্থাৎ money সৃষ্টি বা disappear হয়নি।

Ledger এবং database transaction ব্যবহার করে এই consistency বজায় রাখা হয়।

---

# 24. Database Index

যেসব field দিয়ে frequently search করা হয় সেখানে index ব্যবহার করা গুরুত্বপূর্ণ।

উদাহরণ:

```js
accountSchema.index({
    user: 1,
    status: 1
});
```

এটি compound index।

এখানে MongoDB:

```text
user
+
status
```

এর combination-এর উপর দ্রুত query করার জন্য index ব্যবহার করতে পারে।

যেমন:

```js
Account.findOne({
    user: userId,
    status: "ACTIVE"
});
```

---

# 25. Important Security Rules

Financial backend-এর ক্ষেত্রে কয়েকটি rule গুরুত্বপূর্ণ:

### Never trust client input

Frontend থেকে:

```text
amount = 1000000
```

আসলে সরাসরি trust করা উচিত নয়।

Backend-এ validate করতে হবে।

---

### Validate account ownership

User যেন অন্য user-এর account থেকে টাকা transfer করতে না পারে।

```text
Logged-in User
      │
      ▼
Does this account belong to user?
      │
      ├── NO → Reject
      │
      └── YES → Continue
```

---

### Validate balance

Transfer করার আগে:

```text
Available Balance >= Transfer Amount
```

হতে হবে।

---

### Prevent duplicate transactions

```text
Unique Idempotency Key
```

ব্যবহার করতে হবে।

---

### Use database transactions

Debit এবং credit operation-কে atomic operation হিসেবে handle করা উচিত।

---

# 26. Project-এর Core Concepts

এই backend project-এর সবচেয়ে গুরুত্বপূর্ণ concepts:

```text
Authentication
      │
      ▼
JWT
      │
      ▼
Auth Middleware
      │
      ▼
User
      │
      ▼
Account
      │
      ▼
Ledger
      │
      ▼
Balance Calculation
      │
      ▼
Transaction
      │
      ├── PENDING
      │
      ├── DEBIT
      │
      ├── CREDIT
      │
      └── COMPLETED
      │
      ▼
MongoDB Transaction
      │
      ▼
Commit / Rollback
      │
      ▼
Idempotency
      │
      ▼
Duplicate Transaction Prevention
```

---

# 27. সবচেয়ে গুরুত্বপূর্ণ শেখার বিষয়

এই project থেকে মূলত কয়েকটি backend engineering concept শেখা যায়:

1. **JWT Authentication**
2. **Middleware Architecture**
3. **MongoDB Schema Design**
4. **Mongoose Methods**
5. **MongoDB Aggregation**
6. **Ledger-based Balance Calculation**
7. **Debit/Credit Accounting**
8. **Database Transactions**
9. **Commit and Rollback**
10. **Idempotency**
11. **Duplicate Request Prevention**
12. **Database Indexing**
13. **Token Blacklisting**
14. **TTL Index**
15. **Financial Data Consistency**

---

# 28. Mental Model

পুরো project-টা মনে রাখার সবচেয়ে সহজ উপায়:

```text
USER
 │
 ▼
ACCOUNT
 │
 ▼
LEDGER
 │
 ├── CREDIT
 └── DEBIT
 │
 ▼
BALANCE

USER
 │
 ▼
TRANSACTION
 │
 ├── FROM ACCOUNT
 ├── TO ACCOUNT
 ├── AMOUNT
 ├── IDEMPOTENCY KEY
 └── STATUS
       │
       ├── PENDING
       └── COMPLETED

TRANSACTION
 │
 ▼
MONGODB SESSION
 │
 ├── DEBIT
 ├── CREDIT
 └── UPDATE STATUS
       │
       ├── COMMIT
       └── ROLLBACK
```

---

## Conclusion

এই Ledger Backend-এর মূল idea হলো:

> **Transaction হচ্ছে কী ঘটেছে তার record, আর Ledger হচ্ছে account-এর উপর সেই financial movement-এর accounting record।**

একটি transfer সফলভাবে সম্পন্ন করতে:

```text
Authenticate
    ↓
Validate
    ↓
Check Idempotency
    ↓
Start Transaction
    ↓
Create PENDING Transaction
    ↓
Check Balance
    ↓
DEBIT Sender
    ↓
CREDIT Receiver
    ↓
Mark COMPLETED
    ↓
Commit
```

কোনো গুরুত্বপূর্ণ step fail করলে:

```text
Abort Transaction
        ↓
Rollback
```

এই architecture ব্যবহার করলে backend-এ **consistency, reliability এবং duplicate transaction protection** অনেক বেশি শক্তিশালী হয়।
