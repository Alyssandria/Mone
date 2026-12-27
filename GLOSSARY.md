# Mone

A personal finance tracker for one person's peso money: where it sits, where it goes, and whether there's room to spend. Everything is entered by hand; nothing is linked to a real bank or e-wallet.

## Language

### Money and where it sits

**Wallet**:
A place where money physically sits, such as GCash, a Metrobank account or cash on hand, mirrored by hand in the app. Its balance is its **Opening Balance** moved by every **Income**, **Expense**, **Transfer** and **Balance Adjustment** since.
_Avoid_: Account, card, source

**Opening Balance**:
The amount a **Wallet** held when the user started tracking it.
_Avoid_: Initial amount, starting value

**Savings Wallet**:
A **Wallet** whose whole balance is kept for saving and is never spendable, such as GSave or a Metrobank savings account.
_Avoid_: Savings account, vault

**Savings Goal**:
A target the user is setting money aside for, such as an emergency fund or a new laptop. It says what money is *for*, while a **Wallet** says where it *is*.
_Avoid_: Fund, envelope, piggy bank

**Allocation**:
An amount in one **Wallet** set aside for a **Savings Goal**. The money stays in the **Wallet** but is no longer spendable; a goal's progress is the sum of its allocations.
_Avoid_: Contribution, earmark, reserve

### Money moving

**Expense**:
Money that left a **Wallet** and was spent, tagged with one **Category**.
_Avoid_: Spend, purchase, debit

**Income**:
Money that arrived in a **Wallet** from outside, such as salary or a gift, tagged with one **Category**.
_Avoid_: Deposit, credit, earnings

**Transfer**:
Money moved between two of the user's own **Wallets**, such as a cash-in from Metrobank to GCash. It is neither **Income** nor **Expense**; any fee is a separate **Expense**.
_Avoid_: Cash-in, move

**Balance Adjustment**:
A correction recorded when the user enters a **Wallet**'s real balance and it differs from the tracked one. It is not spending or earning, but can be turned into an **Expense** or **Income** once the user remembers what it was.
_Avoid_: Correction, reconciliation, unlogged expense

**Category**:
A user-editable label that groups **Expenses** (Food, Transport…) or **Income** (Salary, Freelance…).
_Avoid_: Tag, type

### Obligations and planning

**Bill**:
An amount the user owes by a due date, either one-time or recurring, and paid out of one chosen **Cutoff**. Marking it paid creates an **Expense** from a chosen **Wallet**; until it is paid or skipped it reduces **Safe to Spend**, and once its due date passes it is overdue.
_Avoid_: Payable, due, obligation

**Cutoff Date**:
The day payroll closes, twice a month (by default the 10th and the 25th). In a month too short for it, it falls on the last day. The two are always at least 2 days apart. Each one leads to a **Payday**.
_Avoid_: Payroll date, closing date

**Payday**:
The day money from a **Cutoff Date** arrives, a set number of days after it (by default 4, at most 31), moved when it falls on a Sunday to the Saturday before, or to the Monday after if the user chooses.
_Avoid_: Salary day, pay date

**Cutoff**:
The stretch of days from one **Payday** up to the day before the next, named after the **Cutoff Date** that produced it, such as "the 10th cutoff". Planning and trends are measured per cutoff.
_Avoid_: Pay period, month, cycle

**Spending Plan**:
How much the user intends to spend in each **Category**, plus a **Savings Target**, during one **Cutoff**. **Bills** are not part of it; they reduce **Safe to Spend** instead. Each new cutoff starts from the **Default Plan**; unspent amounts do not carry over.
_Avoid_: Budget, allowance

**Default Plan**:
The **Spending Plan** template copied into every new **Cutoff**, which the user can then adjust for that cutoff alone.
_Avoid_: Template, base budget

**Savings Target**:
How much the user means to put toward saving during one **Cutoff**, met by making **Allocations** or by moving money into a **Savings Wallet**.
_Avoid_: Savings budget, savings quota

**Safe to Spend**:
The money free to spend right now in the current **Cutoff**: what sits in non-savings **Wallets**, minus **Allocations**, minus this cutoff's unpaid **Bills**, minus the unmet part of its **Savings Target**.
_Avoid_: Available balance, free money, budget left
