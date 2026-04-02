import React, { useEffect, useMemo, useState } from 'react';
import { Download, TrendingUp, Target, Briefcase, Layers, ShieldCheck, Clock3 } from 'lucide-react';
import { apiFetch } from '../../lib/api';

const WINDOW_OPTIONS = [
  // { key: 'all', label: 'All Data' },
  // { key: '90', label: 'Last 90 Days' },
  // { key: '30', label: 'Last 30 Days' }
];

const FacultyInsights = () => {
  const [internships, setInternships] = useState([]);
  const [loading, setLoading] = useState(true);
  const [windowKey, setWindowKey] = useState('all');

  useEffect(() => {
    const fetchInternships = async () => {
      try {
        setLoading(true);
        const res = await apiFetch('/api/incharge/internships');
        if (res.success) setInternships(res.data || []);
      } catch (err) {
        console.error('Insights fetch error:', err);
      } finally {
        setLoading(false);
      }
    };

    fetchInternships();
  }, []);

  const filteredInternships = useMemo(() => {
    if (windowKey === 'all') return internships;
    const days = Number(windowKey);
    const cutoff = new Date();
    cutoff.setDate(cutoff.getDate() - days);

    return internships.filter((item) => {
      const date = item.updated_at || item.created_at;
      if (!date) return false;
      return new Date(date) >= cutoff;
    });
  }, [internships, windowKey]);

  const summary = useMemo(() => {
    const total = filteredInternships.length;
    const verified = filteredInternships.filter((item) => item.verification_status === 'VERIFIED').length;
    const pending = filteredInternships.filter((item) => item.verification_status === 'PENDING').length;
    const completed = filteredInternships.filter((item) => item.activity_status === 'Completed').length;
    const mappedForCredits = filteredInternships.filter((item) => item.map_for_credits).length;

    return {
      total,
      verified,
      pending,
      completed,
      mappedForCredits,
      verifiedRate: total ? Math.round((verified / total) * 100) : 0,
      completionRate: total ? Math.round((completed / total) * 100) : 0
    };
  }, [filteredInternships]);

  const departmentRows = useMemo(() => {
    const map = new Map();

    filteredInternships.forEach((item) => {
      const dept = item.student_profiles?.dept || 'Unspecified';
      const row = map.get(dept) || { dept, total: 0, verified: 0, completed: 0 };
      row.total += 1;
      if (item.verification_status === 'VERIFIED') row.verified += 1;
      if (item.activity_status === 'Completed') row.completed += 1;
      map.set(dept, row);
    });

    return Array.from(map.values())
      .map((row) => ({
        ...row,
        verifiedRate: row.total ? Math.round((row.verified / row.total) * 100) : 0,
        completedRate: row.total ? Math.round((row.completed / row.total) * 100) : 0
      }))
      .sort((a, b) => b.total - a.total);
  }, [filteredInternships]);

  const typeRows = useMemo(() => {
    const map = new Map();
    filteredInternships.forEach((item) => {
      const type = item.internship_type || 'Unknown';
      map.set(type, (map.get(type) || 0) + 1);
    });

    return Array.from(map.entries())
      .map(([type, count]) => ({
        type,
        count,
        pct: summary.total ? Math.round((count / summary.total) * 100) : 0
      }))
      .sort((a, b) => b.count - a.count);
  }, [filteredInternships, summary.total]);

  const topTech = useMemo(() => {
    const techCounts = new Map();
    filteredInternships.forEach((item) => {
      const stack = Array.isArray(item.exit_survey?.tech_stack) ? item.exit_survey.tech_stack : [];
      stack.forEach((tech) => {
        const key = String(tech || '').trim();
        if (!key) return;
        techCounts.set(key, (techCounts.get(key) || 0) + 1);
      });
    });

    return Array.from(techCounts.entries())
      .map(([tech, count]) => ({ tech, count }))
      .sort((a, b) => b.count - a.count)
      .slice(0, 8);
  }, [filteredInternships]);

  const exportInsightsCsv = () => {
    const rows = [[
      'student_name',
      'reg_no',
      'dept',
      'company',
      'role',
      'internship_type',
      'verification_status',
      'activity_status',
      'map_for_credits',
      'updated_at'
    ]];

    filteredInternships.forEach((item) => {
      rows.push([
        item.student_profiles?.full_name || '',
        item.student_profiles?.reg_no || '',
        item.student_profiles?.dept || '',
        item.company_name || '',
        item.role_title || '',
        item.internship_type || '',
        item.verification_status || '',
        item.activity_status || '',
        item.map_for_credits ? 'true' : 'false',
        item.updated_at || item.created_at || ''
      ]);
    });

    const csv = rows
      .map((row) => row.map((cell) => `"${String(cell).replace(/"/g, '""')}"`).join(','))
      .join('\n');

    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = window.URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `faculty-insights-${new Date().toISOString().slice(0, 10)}.csv`;
    document.body.appendChild(link);
    link.click();
    link.remove();
    window.URL.revokeObjectURL(url);
  };

  if (loading) {
    return (
      <div className="p-10 text-center flex flex-col items-center gap-2">
        <div className="w-8 h-8 border-4 border-blue-200 border-t-blue-600 rounded-full animate-spin"></div>
        <p className="text-sm text-gray-400">Loading insights...</p>
      </div>
    );
  }

  return (
    <div className="space-y-8 animate-in fade-in duration-500">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold text-gray-800">Internship Insights</h2>
          <p className="text-sm text-gray-500 font-medium">On-demand verification, completion, and credit mapping analytics.</p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {WINDOW_OPTIONS.map((option) => (
            <button
              key={option.key}
              onClick={() => setWindowKey(option.key)}
              className={`px-3 py-2 rounded-xl text-xs font-bold border ${windowKey === option.key
                ? 'bg-[#0e4ea7] text-white border-[#0e4ea7]'
                : 'bg-white border-gray-200 text-gray-600'
                }`}
            >
              {option.label}
            </button>
          ))}
          <button
            onClick={exportInsightsCsv}
            className="flex items-center gap-2 px-4 py-2 border border-gray-200 bg-white rounded-xl text-sm font-semibold text-gray-600 hover:bg-gray-50"
          >
            <Download size={16} /> Export Insights
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        {[
          { label: 'Total Internships', value: summary.total, sub: 'Current filtered dataset', icon: <Briefcase size={20} />, color: '#0e4ea7' },
          { label: 'Verification Rate', value: `${summary.verifiedRate}%`, sub: `${summary.verified} verified`, icon: <ShieldCheck size={20} />, color: '#10b981' },
          { label: 'Completion Rate', value: `${summary.completionRate}%`, sub: `${summary.completed} completed`, icon: <Target size={20} />, color: '#f59e0b' },
          { label: 'Pending Reviews', value: summary.pending, sub: 'Needs faculty action', icon: <Clock3 size={20} />, color: '#ef4444' }
        ].map((stat) => (
          <div key={stat.label} className="bg-white p-5 rounded-2xl border border-gray-100 shadow-sm flex flex-col justify-between">
            <div className="flex justify-between items-center mb-4">
              <div className="p-2 rounded-lg" style={{ backgroundColor: `${stat.color}15`, color: stat.color }}>
                {stat.icon}
              </div>
            </div>
            <div>
              <h3 className="text-2xl font-black text-gray-800">{stat.value}</h3>
              <p className="text-xs font-bold text-gray-400 uppercase tracking-wider">{stat.label}</p>
              <p className="text-[11px] text-gray-500 mt-1">{stat.sub}</p>
            </div>
          </div>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        <div className="lg:col-span-2 bg-white rounded-2xl border border-gray-200 shadow-sm overflow-hidden">
          <div className="p-6 border-b border-gray-100 flex items-center gap-2">
            <Layers size={18} className="text-[#0e4ea7]" />
            <h3 className="font-bold text-gray-800">Department Performance Matrix</h3>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead className="bg-gray-50 text-[10px] font-bold text-gray-400 uppercase tracking-widest border-b border-gray-100">
                <tr>
                  <th className="px-6 py-4">Department</th>
                  <th className="px-6 py-4 text-center">Internships</th>
                  <th className="px-6 py-4 text-center">Verified %</th>
                  <th className="px-6 py-4 text-center">Completed %</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-50">
                {departmentRows.map((row) => (
                  <tr key={row.dept} className="hover:bg-gray-50 transition-colors">
                    <td className="px-6 py-4 font-bold text-gray-700 text-sm">{row.dept}</td>
                    <td className="px-6 py-4 text-center text-sm font-medium">{row.total}</td>
                    <td className="px-6 py-4 text-center text-sm font-medium">{row.verifiedRate}%</td>
                    <td className="px-6 py-4 text-center text-sm font-medium">{row.completedRate}%</td>
                  </tr>
                ))}
                {!departmentRows.length && (
                  <tr>
                    <td className="px-6 py-6 text-sm text-gray-400" colSpan={4}>No records available for this window.</td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>

        <div className="bg-white p-6 rounded-2xl border border-gray-200 shadow-sm flex flex-col gap-6">
          <div>
            <h4 className="font-bold text-gray-800 text-sm mb-3">Internship Type Mix</h4>
            <div className="space-y-3">
              {typeRows.slice(0, 6).map((item) => (
                <div key={item.type}>
                  <div className="flex items-center justify-between text-xs font-semibold text-gray-600 mb-1">
                    <span>{item.type}</span>
                    <span>{item.count}</span>
                  </div>
                  <div className="h-2 bg-gray-100 rounded-full overflow-hidden">
                    <div className="h-full bg-[#0e4ea7]" style={{ width: `${item.pct}%` }}></div>
                  </div>
                </div>
              ))}
              {!typeRows.length && <p className="text-xs text-gray-400">No type data available.</p>}
            </div>
          </div>

          <div>
            <h4 className="font-bold text-gray-800 text-sm mb-3">Top Technologies (Exit Survey)</h4>
            <div className="flex flex-wrap gap-2">
              {topTech.map((tech) => (
                <span key={tech.tech} className="px-3 py-1.5 bg-blue-50 text-[#0e4ea7] rounded-full text-xs font-bold">
                  {tech.tech} · {tech.count}
                </span>
              ))}
              {!topTech.length && <p className="text-xs text-gray-400">No exit survey tech stack data yet.</p>}
            </div>
          </div>

          <div className="p-4 bg-gray-900 rounded-xl text-white">
            <h5 className="font-bold text-sm flex items-center gap-2"><TrendingUp size={14} /> Actionable Focus</h5>
            <p className="text-xs text-gray-300 mt-1">
              {summary.pending > 0
                ? `${summary.pending} internship records are still pending verification. Clearing these first will improve completion tracking.`
                : 'No pending verifications in this window. Focus on completion and credit mapping quality checks.'}
            </p>
            <p className="text-xs text-gray-300 mt-2">
              Credit-mapped internships: <strong>{summary.mappedForCredits}</strong>
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};

export default FacultyInsights;
