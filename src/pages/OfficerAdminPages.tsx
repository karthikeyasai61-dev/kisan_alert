import React, { useEffect, useState } from 'react';
import { CheckCircle2, FileText, Search, Send, ShieldCheck, Users } from 'lucide-react';
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { DashboardShell } from '../components/DashboardShell';
import { apiFetch } from '../lib/api';

export function OfficerDashboardPage({ section = 'dashboard' }: { section?: string }) {
  const [data, setData] = useState<any>(null);
  const [farmers, setFarmers] = useState<any[]>([]);
  const [search, setSearch] = useState('');
  const [reviewNotes, setReviewNotes] = useState<Record<string, string>>({});
  const [reviewSaved, setReviewSaved] = useState<string>('');
  const [probReplies, setProbReplies] = useState<Record<string, string>>({});
  const [probSaved, setProbSaved] = useState<string>('');
  const [advForm, setAdvForm] = useState({
    title: '',
    crop_name: 'Paddy (Rice)',
    district: 'Nalgonda',
    state: 'Telangana',
    severity: 'warning',
    content: '',
  });
  const [advSuccess, setAdvSuccess] = useState('');

  const load = () => {
    apiFetch('/officer/dashboard').then(setData);
    apiFetch('/officer/farmers').then((d) => setFarmers(d.farmers || []));
  };

  useEffect(() => {
    load();
  }, []);

  const submitReview = async (id: string) => {
    const notes = reviewNotes[id];
    if (!notes?.trim()) return;
    await apiFetch(`/officer/disease-reports/${id}/review`, {
      method: 'POST',
      body: JSON.stringify({ officer_notes: notes }),
    });
    setReviewSaved(id);
    load();
  };

  const submitProblemReply = async (id: string) => {
    const text = probReplies[id];
    if (!text?.trim()) return;
    await apiFetch(`/officer/problem-reports/${id}/respond`, {
      method: 'POST',
      body: JSON.stringify({ officer_response: text }),
    });
    setProbSaved(id);
    load();
  };

  const publishAdvisory = async (e: React.FormEvent) => {
    e.preventDefault();
    setAdvSuccess('');
    await apiFetch('/officer/advisories', { method: 'POST', body: JSON.stringify(advForm) });
    setAdvForm({ ...advForm, title: '', content: '' });
    setAdvSuccess('Advisory published and farmers notified.');
    load();
  };

  const filteredFarmers = farmers.filter(
    (f) =>
      f.name.toLowerCase().includes(search.toLowerCase()) ||
      f.district.toLowerCase().includes(search.toLowerCase()) ||
      String(f.farmer_code).includes(search)
  );

  return (
    <DashboardShell title={`Agriculture Officer — ${section.replace('-', ' ').toUpperCase()}`}>
      {!data ? (
        <p className="text-sm text-[#64748B]">Loading regional monitoring data...</p>
      ) : (
        <div className="space-y-6">
          {/* KPI Strip */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
            <div className="rounded-2xl bg-white ka-card p-5">
              <p className="text-xs text-[#64748B]">Assigned Farmers</p>
              <p className="text-2xl font-bold text-[#1F2937] mt-1">{data.assigned_farmers_count}</p>
            </div>
            <div className="rounded-2xl bg-white ka-card p-5">
              <p className="text-xs text-[#64748B]">Disease Reports</p>
              <p className="text-2xl font-bold text-[#176B45] mt-1">{data.disease_reports?.length || 0}</p>
            </div>
            <div className="rounded-2xl bg-white ka-card p-5">
              <p className="text-xs text-[#64748B]">Farmer Problem Reports</p>
              <p className="text-2xl font-bold text-[#DC2626] mt-1">{data.problem_reports?.length || 0}</p>
            </div>
            <div className="rounded-2xl bg-white ka-card p-5">
              <p className="text-xs text-[#64748B]">Published Advisories</p>
              <p className="text-2xl font-bold text-[#16A34A] mt-1">{data.advisories?.length || 0}</p>
            </div>
          </div>

          {/* Farmer Problem Reports Section */}
          {(section === 'dashboard' || section === 'disease-reports') && (
            <div className="rounded-3xl bg-white ka-card p-6 space-y-4">
              <h2 className="font-bold text-lg text-[#1F2937] flex items-center gap-2">
                <FileText className="h-5 w-5 text-[#176B45]" /> Farmer Reported Problems ({data.problem_reports?.length || 0})
              </h2>
              {data.problem_reports?.length === 0 ? (
                <p className="text-sm text-[#64748B]">No farmer problem reports submitted yet.</p>
              ) : (
                <div className="grid md:grid-cols-2 gap-4">
                  {data.problem_reports.map((p: any) => (
                    <div key={p.id} className="rounded-2xl bg-[#F7F8F3] border border-slate-200 p-4 space-y-3">
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <p className="text-xs font-bold text-[#176B45]">
                            #{p.farmer_code} {p.farmer_name} · {p.district}, {p.state}
                          </p>
                          <p className="font-bold text-sm text-[#1F2937] mt-0.5">
                            {p.crop_name} ({p.category})
                          </p>
                          <p className="text-xs text-[#64748B]">{new Date(p.created_at).toLocaleString()}</p>
                        </div>
                        <span className={`px-2.5 py-0.5 rounded-full text-[11px] font-bold uppercase ${p.status === 'resolved' ? 'bg-[#E8F5E9] text-[#176B45]' : 'bg-amber-50 text-amber-800'}`}>
                          {p.status}
                        </span>
                      </div>
                      <p className="text-sm text-[#1F2937]">{p.description}</p>
                      {p.image_path && (
                        <img src={p.image_path} alt={p.crop_name} className="h-28 w-full object-cover rounded-xl border border-slate-200" />
                      )}
                      {p.officer_response ? (
                        <div className="rounded-xl bg-[#E8F5E9] p-3 text-xs text-[#176B45]">
                          <strong>Resolved by {p.officer_name}:</strong> {p.officer_response}
                        </div>
                      ) : (
                        <div className="flex gap-2">
                          <input
                            placeholder="Write official solution for the farmer..."
                            value={probReplies[p.id] || ''}
                            onChange={(e) => setProbReplies({ ...probReplies, [p.id]: e.target.value })}
                            className="flex-1 min-h-[38px] px-3 rounded-xl border border-slate-300 text-xs bg-white"
                          />
                          <button
                            type="button"
                            onClick={() => submitProblemReply(p.id)}
                            className="min-h-[38px] px-4 rounded-xl bg-[#176B45] text-white text-xs font-semibold shrink-0"
                          >
                            Resolve & Notify
                          </button>
                        </div>
                      )}
                      {probSaved === p.id && <p className="text-xs text-[#16A34A] font-semibold">Response sent to farmer.</p>}
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* Disease Reports Section */}
          {(section === 'dashboard' || section === 'disease-reports') && (
            <div className="rounded-3xl bg-white ka-card p-6 space-y-4">
              <h2 className="font-bold text-lg text-[#1F2937] flex items-center gap-2">
                <ShieldCheck className="h-5 w-5 text-[#176B45]" /> Farmer Crop Health & Disease Reports
              </h2>
              {data.disease_reports?.length === 0 ? (
                <p className="text-sm text-[#64748B]">No disease scans submitted by farmers yet.</p>
              ) : (
                <div className="grid md:grid-cols-2 gap-4">
                  {data.disease_reports.map((d: any) => (
                    <div key={d.id} className="rounded-2xl bg-[#F7F8F3] border border-slate-200 p-4 space-y-3">
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <p className="text-xs font-bold text-[#176B45]">{d.crop_name}</p>
                          <p className="font-bold text-sm text-[#1F2937]">{d.disease_name}</p>
                          <p className="text-xs text-[#64748B]">Confidence: {d.confidence}% · {new Date(d.created_at).toLocaleDateString()}</p>
                        </div>
                        {d.image_path && (
                          <img src={d.image_path} alt={d.crop_name} className="h-14 w-14 rounded-xl object-cover border border-slate-200" />
                        )}
                      </div>

                      {d.officer_notes ? (
                        <div className="rounded-xl bg-[#E8F5E9] p-3 text-xs text-[#176B45]">
                          <strong>Reviewed ({d.reviewed_by}):</strong> {d.officer_notes}
                        </div>
                      ) : (
                        <div className="flex gap-2">
                          <input
                            placeholder="Write official verification or treatment note..."
                            value={reviewNotes[d.id] || ''}
                            onChange={(e) => setReviewNotes({ ...reviewNotes, [d.id]: e.target.value })}
                            className="flex-1 min-h-[38px] px-3 rounded-xl border border-slate-300 text-xs bg-white"
                          />
                          <button
                            type="button"
                            onClick={() => submitReview(d.id)}
                            className="min-h-[38px] px-4 rounded-xl bg-[#176B45] text-white text-xs font-semibold shrink-0"
                          >
                            Verify & Notify
                          </button>
                        </div>
                      )}
                      {reviewSaved === d.id && <p className="text-xs text-[#16A34A] font-semibold">Saved & farmer notified.</p>}
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* Advisories Section */}
          {(section === 'dashboard' || section === 'advisories') && (
            <div className="grid lg:grid-cols-12 gap-6">
              <form onSubmit={publishAdvisory} className="lg:col-span-6 rounded-3xl bg-white ka-card p-6 space-y-3">
                <h2 className="font-bold text-[#1F2937] flex items-center gap-2">
                  <Send className="h-4 w-4 text-[#176B45]" /> Publish Official Regional Advisory
                </h2>
                <input
                  required
                  placeholder="Advisory Title"
                  value={advForm.title}
                  onChange={(e) => setAdvForm({ ...advForm, title: e.target.value })}
                  className="w-full min-h-[42px] px-3 rounded-xl border border-slate-300 text-sm"
                />
                <div className="grid grid-cols-3 gap-2">
                  <input value={advForm.crop_name} onChange={(e) => setAdvForm({ ...advForm, crop_name: e.target.value })} className="min-h-[40px] px-3 rounded-xl border border-slate-300 text-sm" />
                  <input value={advForm.district} onChange={(e) => setAdvForm({ ...advForm, district: e.target.value })} className="min-h-[40px] px-3 rounded-xl border border-slate-300 text-sm" />
                  <select value={advForm.severity} onChange={(e) => setAdvForm({ ...advForm, severity: e.target.value })} className="min-h-[40px] px-2 rounded-xl border border-slate-300 text-sm bg-white">
                    <option value="info">Info</option>
                    <option value="warning">Warning</option>
                    <option value="critical">Critical</option>
                  </select>
                </div>
                <textarea
                  required
                  rows={3}
                  placeholder="Verified advisory details..."
                  value={advForm.content}
                  onChange={(e) => setAdvForm({ ...advForm, content: e.target.value })}
                  className="w-full p-3 rounded-xl border border-slate-300 text-sm"
                />
                <button type="submit" className="min-h-[42px] px-5 rounded-xl bg-[#176B45] text-white text-sm font-semibold">
                  Publish & Notify Farmers
                </button>
                {advSuccess && (
                  <p className="text-xs text-[#16A34A] font-semibold flex items-center gap-1">
                    <CheckCircle2 className="h-3.5 w-3.5" /> {advSuccess}
                  </p>
                )}
              </form>

              <div className="lg:col-span-6 rounded-3xl bg-white ka-card p-6 space-y-3">
                <h2 className="font-bold text-[#1F2937] flex items-center gap-2">
                  <FileText className="h-4 w-4 text-[#176B45]" /> Published Advisories ({data.advisories?.length || 0})
                </h2>
                <div className="space-y-2.5 max-h-72 overflow-y-auto">
                  {data.advisories?.map((a: any) => (
                    <div key={a.id} className="rounded-2xl bg-[#F7F8F3] p-3.5 border border-slate-100">
                      <div className="flex justify-between text-xs text-[#176B45] font-bold">
                        <span>{a.crop_name} · {a.district}</span>
                        <span className="uppercase">{a.severity}</span>
                      </div>
                      <p className="font-bold text-sm text-[#1F2937] mt-1">{a.title}</p>
                      <p className="text-xs text-[#64748B] mt-0.5">{a.content}</p>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* Farmers Directory */}
          {(section === 'dashboard' || section === 'farmers') && (
            <div className="rounded-3xl bg-white ka-card p-6 space-y-4 overflow-x-auto">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <h2 className="font-bold text-[#1F2937] flex items-center gap-2">
                  <Users className="h-4 w-4 text-[#176B45]" /> Registered Farmers ({filteredFarmers.length})
                </h2>
                <div className="relative min-w-[220px]">
                  <Search className="h-4 w-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    placeholder="Search name, district, or #ID..."
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    className="w-full min-h-[38px] pl-9 pr-3 rounded-xl border border-slate-300 text-xs"
                  />
                </div>
              </div>
              <table className="w-full text-left text-sm">
                <thead className="bg-[#F7F8F3] text-xs text-[#64748B]">
                  <tr>
                    <th className="p-3">Farmer ID</th>
                    <th className="p-3">Name</th>
                    <th className="p-3">District / State</th>
                    <th className="p-3">Active Crops</th>
                    <th className="p-3">Land (Acres)</th>
                    <th className="p-3">Mobile</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {filteredFarmers.map((f) => (
                    <tr key={f.id}>
                      <td className="p-3 font-bold text-[#176B45]">#{f.farmer_code}</td>
                      <td className="p-3 font-medium">{f.name}</td>
                      <td className="p-3 text-[#64748B]">{f.district}, {f.state}</td>
                      <td className="p-3 text-xs">{f.crops?.join(', ') || '—'}</td>
                      <td className="p-3">{f.total_land_acres}</td>
                      <td className="p-3 text-xs text-[#64748B]">{f.mobile}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}
    </DashboardShell>
  );
}

export function AdminDashboardPage({ section = 'dashboard' }: { section?: string }) {
  const [analytics, setAnalytics] = useState<any>(null);
  const [users, setUsers] = useState<any[]>([]);
  const [userSearch, setUserSearch] = useState('');
  const [alertForm, setAlertForm] = useState({
    category: 'weather',
    severity: 'warning',
    title: '',
    message: '',
  });
  const [broadcastMsg, setBroadcastMsg] = useState('');

  const load = () => {
    apiFetch('/admin/analytics').then(setAnalytics);
    apiFetch('/admin/users').then((d) => setUsers(d.users || []));
  };

  useEffect(() => {
    load();
  }, []);

  const updateUser = async (userId: string, payload: { role?: string; is_active?: boolean }) => {
    await apiFetch(`/admin/users/${userId}/role`, {
      method: 'PATCH',
      body: JSON.stringify(payload),
    });
    load();
  };

  const broadcast = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await apiFetch('/admin/alerts/broadcast', {
      method: 'POST',
      body: JSON.stringify(alertForm),
    });
    setBroadcastMsg(`Dispatched to ${res.dispatched_count} farmer(s) at ${new Date(res.delivered_at).toLocaleTimeString()}.`);
    setAlertForm({ ...alertForm, title: '', message: '' });
    load();
  };

  const filteredUsers = users.filter(
    (u) =>
      u.name.toLowerCase().includes(userSearch.toLowerCase()) ||
      u.email.toLowerCase().includes(userSearch.toLowerCase()) ||
      String(u.farmer_code || '').includes(userSearch)
  );

  return (
    <DashboardShell title={`Admin Control Centre — ${section.replace('-', ' ').toUpperCase()}`}>
      {!analytics ? (
        <p className="text-sm text-[#64748B]">Loading live Cloud Firestore analytics...</p>
      ) : (
        <div className="space-y-6">
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
            <div className="rounded-2xl bg-white ka-card p-4">
              <p className="text-xs text-[#64748B]">Total Farmers</p>
              <p className="text-2xl font-bold text-[#1F2937]">{analytics.metrics.total_farmers}</p>
            </div>
            <div className="rounded-2xl bg-white ka-card p-4">
              <p className="text-xs text-[#64748B]">Active Crops</p>
              <p className="text-2xl font-bold text-[#176B45]">{analytics.metrics.active_farms}</p>
            </div>
            <div className="rounded-2xl bg-white ka-card p-4">
              <p className="text-xs text-[#64748B]">Disease Scans</p>
              <p className="text-2xl font-bold text-[#F59E0B]">{analytics.metrics.disease_reports}</p>
            </div>
            <div className="rounded-2xl bg-white ka-card p-4">
              <p className="text-xs text-[#64748B]">Alerts Generated</p>
              <p className="text-2xl font-bold text-[#16A34A]">{analytics.metrics.alerts_generated}</p>
            </div>
          </div>

          {(section === 'dashboard' || section === 'analytics' || section === 'alerts') && (
            <div className="grid lg:grid-cols-12 gap-6">
              {(section === 'dashboard' || section === 'analytics') && (
                <div className={`${section === 'analytics' ? 'lg:col-span-12' : 'lg:col-span-6'} rounded-3xl bg-white ka-card p-6`}>
                  <h2 className="font-bold text-[#1F2937] mb-3">Live Crop Distribution (Cloud Firestore)</h2>
                  <div className="h-60 w-full">
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart data={analytics.crop_distribution}>
                        <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                        <XAxis dataKey="name" tick={{ fontSize: 11 }} />
                        <YAxis allowDecimals={false} tick={{ fontSize: 11 }} />
                        <Tooltip />
                        <Bar dataKey="count" fill="#176B45" radius={[6, 6, 0, 0]} />
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                </div>
              )}

              {(section === 'dashboard' || section === 'alerts') && (
                <form onSubmit={broadcast} className={`${section === 'alerts' ? 'lg:col-span-12' : 'lg:col-span-6'} rounded-3xl bg-white ka-card p-6 space-y-3`}>
                  <h2 className="font-bold text-[#1F2937]">Broadcast Alert to All Farmers</h2>
                  <div className="grid grid-cols-2 gap-2">
                    <select value={alertForm.category} onChange={(e) => setAlertForm({ ...alertForm, category: e.target.value })} className="min-h-[40px] px-3 rounded-xl border border-slate-300 text-sm bg-white">
                      <option value="weather">Weather</option>
                      <option value="irrigation">Irrigation</option>
                      <option value="schemes">Gov Schemes</option>
                      <option value="market">Market</option>
                      <option value="crop_health">Crop Health</option>
                    </select>
                    <select value={alertForm.severity} onChange={(e) => setAlertForm({ ...alertForm, severity: e.target.value })} className="min-h-[40px] px-3 rounded-xl border border-slate-300 text-sm bg-white">
                      <option value="info">Info</option>
                      <option value="warning">Warning</option>
                      <option value="critical">Critical</option>
                    </select>
                  </div>
                  <input required placeholder="Alert Title" value={alertForm.title} onChange={(e) => setAlertForm({ ...alertForm, title: e.target.value })} className="w-full min-h-[40px] px-3 rounded-xl border border-slate-300 text-sm" />
                  <textarea required rows={2} placeholder="Alert message..." value={alertForm.message} onChange={(e) => setAlertForm({ ...alertForm, message: e.target.value })} className="w-full p-3 rounded-xl border border-slate-300 text-sm" />
                  <button type="submit" className="min-h-[42px] px-5 rounded-xl bg-[#176B45] text-white text-sm font-semibold">
                    Broadcast Alert
                  </button>
                  {broadcastMsg && <p className="text-xs text-[#16A34A] font-semibold">{broadcastMsg}</p>}
                </form>
              )}
            </div>
          )}

          {(section === 'dashboard' || section === 'users') && (
            <div className="rounded-3xl bg-white ka-card p-6 space-y-4 overflow-x-auto">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <h2 className="font-bold text-[#1F2937]">User & Role Management ({filteredUsers.length})</h2>
                <div className="relative min-w-[220px]">
                  <Search className="h-4 w-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    placeholder="Search name, email, or #ID..."
                    value={userSearch}
                    onChange={(e) => setUserSearch(e.target.value)}
                    className="w-full min-h-[38px] pl-9 pr-3 rounded-xl border border-slate-300 text-xs"
                  />
                </div>
              </div>
              <table className="w-full text-left text-sm">
                <thead className="bg-[#F7F8F3] text-xs text-[#64748B]">
                  <tr>
                    <th className="p-3">ID</th>
                    <th className="p-3">Name</th>
                    <th className="p-3">Email</th>
                    <th className="p-3">Role</th>
                    <th className="p-3">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {filteredUsers.map((u) => (
                    <tr key={u.id}>
                      <td className="p-3 font-bold text-[#176B45]">#{u.farmer_code || '—'}</td>
                      <td className="p-3 font-medium">{u.name}</td>
                      <td className="p-3 text-[#64748B]">{u.email}</td>
                      <td className="p-3">
                        <select
                          value={u.role}
                          onChange={(e) => updateUser(u.id, { role: e.target.value })}
                          className="min-h-[34px] px-2 rounded-lg border border-slate-300 text-xs bg-white"
                        >
                          <option value="farmer">Farmer</option>
                          <option value="officer">Officer</option>
                          <option value="admin">Admin</option>
                        </select>
                      </td>
                      <td className="p-3">
                        <button
                          type="button"
                          onClick={() => updateUser(u.id, { is_active: !u.is_active })}
                          className={`px-3 py-1 rounded-full text-xs font-bold ${
                            u.is_active !== false ? 'bg-[#E8F5E9] text-[#176B45]' : 'bg-red-50 text-[#DC2626]'
                          }`}
                        >
                          {u.is_active !== false ? 'Active' : 'Disabled'}
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {(section === 'dashboard' || section === 'audit-logs') && (
            <div className="rounded-3xl bg-white ka-card p-6 overflow-x-auto">
              <h2 className="font-bold text-[#1F2937] mb-3">Security Audit Logs</h2>
              <table className="w-full text-left text-xs">
                <thead className="bg-[#F7F8F3] text-[#64748B]">
                  <tr>
                    <th className="p-3">Action</th>
                    <th className="p-3">Resource</th>
                    <th className="p-3">Role</th>
                    <th className="p-3">Status</th>
                    <th className="p-3">Timestamp</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {analytics.recent_audit_logs?.map((l: any) => (
                    <tr key={l.id}>
                      <td className="p-3 font-semibold">{l.action}</td>
                      <td className="p-3 text-[#64748B]">{l.resource}</td>
                      <td className="p-3">{l.user_role || 'anonymous'}</td>
                      <td className="p-3">{l.status_code}</td>
                      <td className="p-3 text-[#64748B]">{new Date(l.created_at).toLocaleString()}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}
    </DashboardShell>
  );
}
