import { FormEvent, useEffect, useState } from 'react';
import { Building2, FileText, Image as ImageIcon, Paperclip, Users } from 'lucide-react';
import { Button } from './components/ui/button';
import { Card } from './components/ui/card';

type Attachment = { id: number; originalName: string; mimeType: string; size: number };
type Customer = {
  id: number; name: string; email: string | null; phone: string | null;
  company: string | null; notes: string | null; attachments: Attachment[];
};
const API = import.meta.env.VITE_API_URL || 'http://localhost:3000/api';
const formatSize = (bytes: number) => `${(bytes / 1024 / 1024).toFixed(2)} MB`;

export default function App() {
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [selected, setSelected] = useState<number | null>(null);
  const [form, setForm] = useState({ name: '', email: '', phone: '', company: '', notes: '' });
  const [file, setFile] = useState<File | null>(null);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');
  const [editing, setEditing] = useState<number | null>(null);
  const [editForm, setEditForm] = useState({ name: '', email: '', phone: '', company: '', notes: '' });
  const [editError, setEditError] = useState('');

  async function load() {
    const res = await fetch(`${API}/customers`);
    if (!res.ok) throw new Error('Could not load customers');
    const data: Customer[] = await res.json();
    setCustomers(data);
    if (selected && !data.some((c) => c.id === selected)) setSelected(null);
  }
  useEffect(() => { void load().catch((e) => setMessage(e.message)); }, []);

  const current = customers.find((c) => c.id === selected) ?? null;

  async function createCustomer(e: FormEvent) {
    e.preventDefault(); setBusy(true); setMessage('');
    try {
      const res = await fetch(`${API}/customers`, {
        method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(form),
      });
      if (!res.ok) throw new Error((await res.json()).message || 'Could not create customer');
      const customer = await res.json();
      setForm({ name: '', email: '', phone: '', company: '', notes: '' });
      await load(); setSelected(customer.id); setMessage('Customer added successfully');
    } catch (e) { setMessage(e instanceof Error ? e.message : 'Request failed'); }
    finally { setBusy(false); }
  }

  function startEdit(c: Customer) {
    setEditing(c.id); setEditError(''); setMessage('');
    setEditForm({ name: c.name, email: c.email ?? '', phone: c.phone ?? '', company: c.company ?? '', notes: c.notes ?? '' });
  }

  async function updateCustomer(e: FormEvent) {
    e.preventDefault();
    if (editing === null) return;
    setBusy(true); setEditError('');
    try {
      const res = await fetch(`${API}/customers/${editing}`, {
        method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(editForm),
      });
      if (!res.ok) throw new Error((await res.json()).message || 'Could not update customer');
      await load(); setEditing(null); setMessage('Customer updated successfully');
    } catch (e) { setEditError(e instanceof Error ? e.message : 'Request failed'); }
    finally { setBusy(false); }
  }

  async function uploadFile(e: FormEvent) {
    e.preventDefault();
    if (!selected || !file) return;
    setBusy(true); setMessage('');
    try {
      const body = new FormData(); body.append('file', file);
      const res = await fetch(`${API}/customers/${selected}/attachments`, { method: 'POST', body });
      if (!res.ok) {
        const err = await res.json();
        throw new Error(Array.isArray(err.message) ? err.message.join(', ') : err.message || 'Upload failed');
      }
      setFile(null); await load(); setMessage('File uploaded successfully');
    } catch (e) { setMessage(e instanceof Error ? e.message : 'Upload failed'); }
    finally { setBusy(false); }
  }

  async function deleteCustomer(id: number) {
    if (!confirm('Delete this customer?')) return;
    const res = await fetch(`${API}/customers/${id}`, { method: 'DELETE' });
    if (res.ok) { if (selected === id) setSelected(null); await load(); }
    else setMessage('Could not delete customer');
  }

  return (
    <main className="min-h-screen bg-slate-50 text-slate-900">
      <header className="border-b bg-white">
        <div className="mx-auto flex max-w-6xl items-center gap-3 px-5 py-4">
          <div className="rounded-lg bg-indigo-600 p-2 text-white"><Users size={21} /></div>
          <div><h1 className="text-xl font-bold">Simple CRM</h1><p className="text-xs text-slate-500">Customer management</p></div>
          <span className="ml-auto text-sm text-slate-500">Azure deployment starter</span>
        </div>
      </header>

      <div className="mx-auto grid max-w-6xl gap-6 px-5 py-8 lg:grid-cols-[340px_1fr]">
        <section>
          <Card className="p-5">
            <h2 className="mb-4 font-semibold">Add customer</h2>
            <form onSubmit={createCustomer} className="space-y-3">
              {([
                ['name', 'Customer name *'], ['email', 'Email'], ['phone', 'Phone'], ['company', 'Company'],
              ] as const).map(([key, label]) => (
                <input key={key} required={key === 'name'} type={key === 'email' ? 'email' : 'text'}
                  placeholder={label} value={form[key]} onChange={(e) => setForm({ ...form, [key]: e.target.value })}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm outline-none focus:border-indigo-500" />
              ))}
              <textarea placeholder="Notes" rows={3} value={form.notes}
                onChange={(e) => setForm({ ...form, notes: e.target.value })}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm outline-none focus:border-indigo-500" />
              <Button type="submit" disabled={busy} className="w-full">Save customer</Button>
            </form>
          </Card>
        </section>

        <section className="min-w-0">
          {message && <p className="mb-4 rounded-lg bg-indigo-50 p-3 text-sm text-indigo-800">{message}</p>}
          <Card className="mb-5 overflow-hidden">
            <div className="flex items-center justify-between px-5 py-4">
              <h2 className="font-semibold">Customers</h2><span className="text-xs text-slate-500">{customers.length} total</span>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="border-y bg-slate-50 text-xs uppercase tracking-wider text-slate-500">
                  <tr>
                    {['Name', 'Email', 'Phone', 'Company'].map((heading) => (
                      <th key={heading} scope="col" className="px-5 py-3 font-semibold">{heading}</th>
                    ))}
                    <th scope="col" className="px-5 py-3 text-right font-semibold">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y">
                  {customers.map((customer) => (
                    <tr key={customer.id} onClick={() => setSelected(customer.id)}
                      className={`cursor-pointer ${selected === customer.id ? 'bg-indigo-50' : 'hover:bg-slate-50'}`}>
                      <td className="px-5 py-3 font-medium">
                        <button type="button" className="text-left hover:underline">{customer.name}</button>
                      </td>
                      <td className="px-5 py-3">{customer.email || '—'}</td>
                      <td className="whitespace-nowrap px-5 py-3">{customer.phone || '—'}</td>
                      <td className="px-5 py-3">{customer.company || '—'}</td>
                      <td className="px-5 py-3 text-right">
                        <Button variant="outline" aria-label={`Edit ${customer.name}`}
                          onClick={(e) => { e.stopPropagation(); setSelected(customer.id); startEdit(customer); }}>Edit</Button>
                      </td>
                    </tr>
                  ))}
                  {customers.length === 0 && (
                    <tr><td colSpan={5} className="px-5 py-4 text-slate-500">No customers yet.</td></tr>
                  )}
                </tbody>
              </table>
            </div>
          </Card>
          {current ? (
            <div className="space-y-5">
              <Card className="p-6">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div><p className="text-xs font-semibold uppercase tracking-wider text-indigo-600">Customer profile</p>
                    <h2 className="mt-1 text-2xl font-bold">{current.name}</h2></div>
                  <div className="flex gap-2">
                    <Button variant="outline" onClick={() => startEdit(current)}>Edit customer</Button>
                    <Button variant="outline" onClick={() => void deleteCustomer(current.id)}>Delete customer</Button>
                  </div>
                </div>
                <div className="mt-5 grid gap-4 sm:grid-cols-2">
                  <div><p className="text-xs text-slate-500">Email</p><p className="mt-1">{current.email || '—'}</p></div>
                  <div><p className="text-xs text-slate-500">Phone</p><p className="mt-1">{current.phone || '—'}</p></div>
                  <div><p className="text-xs text-slate-500">Company</p><p className="mt-1 flex items-center gap-2"><Building2 size={15}/>{current.company || '—'}</p></div>
                  <div><p className="text-xs text-slate-500">Notes</p><p className="mt-1">{current.notes || '—'}</p></div>
                </div>
              </Card>

              <Card className="p-6">
                <div className="mb-4 flex items-center gap-2"><Paperclip size={18}/><h3 className="font-semibold">Upload documents</h3></div>
                <form onSubmit={uploadFile} className="flex flex-col gap-3 sm:flex-row sm:items-center">
                  <input type="file" accept=".png,.jpg,.jpeg,.webp,.pdf,application/pdf,image/png,image/jpeg,image/webp"
                    onChange={(e) => setFile(e.target.files?.[0] || null)} className="min-w-0 flex-1 text-sm" />
                  <Button type="submit" disabled={busy || !file}>Upload file</Button>
                </form>
                <p className="mt-2 text-xs text-slate-500">Allowed: PNG, JPG, WEBP, PDF. Maximum 10 MB.</p>
              </Card>

              <Card className="p-6">
                <h3 className="mb-4 font-semibold">Attachments ({current.attachments.length})</h3>
                <div className="space-y-3">
                  {current.attachments.map((attachment) => (
                    <div key={attachment.id} className="flex items-center gap-3 rounded-lg border p-3">
                      {attachment.mimeType === 'application/pdf' ? <FileText className="text-rose-600" /> : <ImageIcon className="text-indigo-600" />}
                      <div className="min-w-0 flex-1"><p className="truncate text-sm font-medium">{attachment.originalName}</p><p className="text-xs text-slate-500">{formatSize(attachment.size)}</p></div>
                      <a className="text-sm font-medium text-indigo-600 hover:underline" href={`${API}/customers/attachments/${attachment.id}/download`}>Download</a>
                    </div>
                  ))}
                  {current.attachments.length === 0 && <p className="text-sm text-slate-500">No files uploaded for this customer.</p>}
                </div>
              </Card>
            </div>
          ) : (
            <Card className="flex min-h-72 flex-col items-center justify-center p-8 text-center">
              <Users size={34} className="text-slate-300" /><h2 className="mt-3 font-semibold">Select a customer</h2>
              <p className="mt-1 text-sm text-slate-500">Choose a customer from the table to view details and attachments.</p>
            </Card>
          )}
        </section>
      </div>

      {editing !== null && (
        <div className="fixed inset-0 z-10 flex items-center justify-center bg-slate-900/40 p-4">
          <Card role="dialog" aria-modal="true" aria-labelledby="edit-title" className="max-h-full w-full max-w-md overflow-y-auto p-5"
            onKeyDown={(e) => { if (e.key === 'Escape' && !busy) setEditing(null); }}>
            <h2 id="edit-title" className="mb-4 font-semibold">Edit customer</h2>
            {editError && <p role="alert" className="mb-3 rounded-lg bg-rose-50 p-3 text-sm text-rose-700">{editError}</p>}
            <form onSubmit={updateCustomer} className="space-y-3">
              {([
                ['name', 'Customer name *'], ['email', 'Email'], ['phone', 'Phone'], ['company', 'Company'],
              ] as const).map(([key, label]) => (
                <label key={key} className="block text-xs text-slate-500">{label}
                  <input required={key === 'name'} autoFocus={key === 'name'} type={key === 'email' ? 'email' : 'text'}
                    value={editForm[key]} onChange={(e) => setEditForm({ ...editForm, [key]: e.target.value })}
                    className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 outline-none focus:border-indigo-500" />
                </label>
              ))}
              <label className="block text-xs text-slate-500">Notes
                <textarea rows={3} value={editForm.notes}
                  onChange={(e) => setEditForm({ ...editForm, notes: e.target.value })}
                  className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 outline-none focus:border-indigo-500" />
              </label>
              <div className="flex justify-end gap-2">
                <Button type="button" variant="outline" disabled={busy} onClick={() => setEditing(null)}>Cancel</Button>
                <Button type="submit" disabled={busy}>Save changes</Button>
              </div>
            </form>
          </Card>
        </div>
      )}
    </main>
  );
}
