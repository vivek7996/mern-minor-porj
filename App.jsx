import React, { useEffect, useState } from 'react';

const currency = (n) => `₹${n.toFixed(2)}`;

function App() {
  const [members, setMembers] = useState([]);
  const [newMember, setNewMember] = useState('');
  const [expenses, setExpenses] = useState([]);
  const [debts, setDebts] = useState([]);
  const [transactions, setTransactions] = useState([]);
  const [paidBy, setPaidBy] = useState('');
  const [amount, setAmount] = useState('');
  const [description, setDescription] = useState('');
  const [selectedMember, setSelectedMember] = useState('');
  const [error, setError] = useState('');

  const loadAll = async () => {
    const [mRes, eRes, dRes, tRes] = await Promise.all([
      fetch('/members'),
      fetch('/expenses'),
      fetch('/debts'),
      fetch('/transactions'),
    ]);
    setMembers(await mRes.json());
    setExpenses(await eRes.json());
    setDebts(await dRes.json());
    setTransactions(await tRes.json());
  };

  useEffect(() => {
    loadAll().catch(console.error);
  }, []);

  const handleAddMember = async (e) => {
    e.preventDefault();
    setError('');
    if (!newMember.trim()) return;
    try {
      const res = await fetch('/members', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name: newMember.trim() }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || 'Unable to add member');
      } else {
        setMembers(data);
        setNewMember('');
      }
    } catch (err) {
      setError('Network error');
    }
  };

const handleAddExpense = async (e) => {
    e.preventDefault();
    setError('');
    const amt = Number(amount);
    if (!paidBy || !amt || amt <= 0) return;
    try {
      const res = await fetch('/expenses', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ paidBy, amount: amt, description }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || 'Unable to add expense');
      } else {
        await loadAll();
        setPaidBy('');
        setAmount('');
        setDescription('');
      }
    } catch (err) {
      setError('Network error');
    }
  };

  const handleReset = async () => {
    if (!window.confirm('Are you sure you want to reset all data? This cannot be undone.')) {
      return;
    }
    setError('');
    try {
      const res = await fetch('/reset', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
      });
      if (res.ok) {
        await loadAll();
      } else {
        setError('Unable to reset data');
      }
    } catch (err) {
      setError('Network error');
    }
  };

  const filteredDebts = selectedMember
    ? debts.filter(d => d.from === selectedMember || d.to === selectedMember)
    : debts;

return (
    <div className="app">
      <header className="header">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <div>
            <h1>Expense Sharing System</h1>
            <p>Pair-wise owes model with automatic settlement</p>
          </div>
          {(members.length > 0 || expenses.length > 0) && (
            <button onClick={handleReset} style={{ backgroundColor: '#dc3545', color: 'white', border: 'none', padding: '8px 16px', borderRadius: '4px', cursor: 'pointer' }}>
              Reset All Data
            </button>
          )}
        </div>
      </header>

      {error && <div className="error">{error}</div>}

      <div className="layout">
        <section className="card">
          <h2>Members</h2>
          <form onSubmit={handleAddMember} className="form-row">
            <input
              type="text"
              placeholder="Member name"
              value={newMember}
              onChange={(e) => setNewMember(e.target.value)}
            />
            <button type="submit">Add</button>
          </form>
          <ul className="list">
            {members.map(m => (
              <li key={m}>{m}</li>
            ))}
          </ul>
        </section>

        <section className="card">
          <h2>Add Expense</h2>
          <form onSubmit={handleAddExpense} className="form-column">
            <label>
              Paid By
              <select value={paidBy} onChange={e => setPaidBy(e.target.value)}>
                <option value="">Select member</option>
                {members.map(m => (
                  <option key={m} value={m}>{m}</option>
                ))}
              </select>
            </label>
            <label>
              Amount
              <input
                type="number"
                step="0.01"
                value={amount}
                onChange={e => setAmount(e.target.value)}
              />
            </label>
            <label>
              Description
              <input
                type="text"
                value={description}
                onChange={e => setDescription(e.target.value)}
              />
            </label>
            <button type="submit">Save Expense</button>
          </form>
        </section>
      </div>

      <section className="card">
        <div className="card-header">
          <h2>Debts Dashboard</h2>
          <select
            value={selectedMember}
            onChange={e => setSelectedMember(e.target.value)}
          >
            <option value="">All members</option>
            {members.map(m => (
              <option key={m} value={m}>{m}</option>
            ))}
          </select>
        </div>
        {filteredDebts.length === 0 ? (
          <p>No debts. All settled!</p>
        ) : (
          <ul className="debts-list">
            {filteredDebts.map((d, idx) => {
              const isOwes = selectedMember === d.from;
              const cls = isOwes ? 'debt-owes' : selectedMember === d.to ? 'debt-receives' : '';
              return (
                <li key={idx} className={cls}>
                  <span>{d.from} owes {d.to}</span>
                  <span>{currency(d.amount)}</span>
                </li>
              );
            })}
          </ul>
        )}
      </section>

      <section className="card">
        <h2>Transaction History</h2>
        
        {transactions.length === 0 ? (
          <p>No expenses recorded yet.</p>
        ) : (
          <table className="table">
            <thead>
              <tr>
                <th>Date</th>
                <th>Paid By</th>
                <th>Description</th>
                <th>Amount</th>
              </tr>
            </thead>
            <tbody>
              {transactions.map(tx => (
                <tr key={tx.id}>
                  <td>{new Date(tx.createdAt).toLocaleString()}</td>
                  <td>{tx.paidBy}</td>
                  <td>{tx.description}</td>
                  <td>{currency(tx.amount)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </section>
    </div>
  );
}

export default App;
