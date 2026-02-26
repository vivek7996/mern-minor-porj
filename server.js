const express = require('express');
const fs = require('fs');
const path = require('path');
const cors = require('cors');

const app = express();
const PORT = process.env.PORT || 5000;

app.use(cors());
app.use(express.json());

const DATA_FILE = path.join(__dirname, 'data.json');

function loadData() {
  if (!fs.existsSync(DATA_FILE)) {
    return { members: [], expenses: [] };
  }
  const raw = fs.readFileSync(DATA_FILE, 'utf-8');
  try {
    return JSON.parse(raw);
  } catch (e) {
    return { members: [], expenses: [] };
  }
}

function saveData(data) {
  fs.writeFileSync(DATA_FILE, JSON.stringify(data, null, 2));
}

function calculateDebts(members, expenses) {
  const balances = {};
  members.forEach(m => { balances[m] = 0; });

  expenses.forEach(exp => {
    const { paidBy, amount } = exp;
    const share = amount / members.length;
    members.forEach(m => {
      if (m === paidBy) {
        balances[m] += amount - share;
      } else {
        balances[m] -= share;
      }
    });
  });

  const debtList = [];
  const creditors = [];
  const debtors = [];

  Object.entries(balances).forEach(([name, bal]) => {
    if (bal > 0.01) creditors.push({ name, amount: bal });
    else if (bal < -0.01) debtors.push({ name, amount: -bal });
  });

  let i = 0, j = 0;
  while (i < debtors.length && j < creditors.length) {
    const debtor = debtors[i];
    const creditor = creditors[j];
    const settled = Math.min(debtor.amount, creditor.amount);

    if (settled > 0.01) {
      debtList.push({ from: debtor.name, to: creditor.name, amount: Number(settled.toFixed(2)) });
    }

    debtor.amount -= settled;
    creditor.amount -= settled;

    if (debtor.amount <= 0.01) i++;
    if (creditor.amount <= 0.01) j++;
  }

  return debtList;
}

app.get('/members', (req, res) => {
  const data = loadData();
  res.json(data.members);
});

app.post('/members', (req, res) => {
  const { name } = req.body;
  if (!name || !name.trim()) {
    return res.status(400).json({ error: 'Name is required' });
  }
  const data = loadData();
  if (data.members.includes(name.trim())) {
    return res.status(400).json({ error: 'Member already exists' });
  }
  data.members.push(name.trim());
  saveData(data);
  res.status(201).json(data.members);
});

app.get('/expenses', (req, res) => {
  const data = loadData();
  res.json(data.expenses);
});

app.post('/expenses', (req, res) => {
  const { paidBy, amount, description } = req.body;
  const data = loadData();

  if (!paidBy || typeof amount !== 'number' || amount <= 0) {
    return res.status(400).json({ error: 'Invalid expense' });
  }
  if (!data.members.includes(paidBy)) {
    return res.status(400).json({ error: 'Payer must be an existing member' });
  }

  const expense = {
    id: Date.now(),
    paidBy,
    amount,
    description: description || '',
    createdAt: new Date().toISOString(),
  };

  data.expenses.push(expense);
  saveData(data);
  res.status(201).json(expense);
});

app.get('/debts', (req, res) => {
  const data = loadData();
  const debts = calculateDebts(data.members, data.expenses);
  res.json(debts);
});

app.get('/transactions', (req, res) => {
  const data = loadData();
  res.json(data.expenses);
});

app.post('/reset', (req, res) => {
  const data = { members: [], expenses: [] };
  saveData(data);
  res.json({ message: 'All data has been reset' });
});

app.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
});
