import { connectDB } from "@/lib/db";
import { Lead } from "@/models/Lead";
import { plain } from "@/lib/utils";

type LeadRow = {
  _id: string;
  name?: string;
  email: string;
  topic?: string;
  message: string;
  status: "new" | "contacted" | "closed";
  createdAt: string;
};

const statusClass: Record<LeadRow["status"], string> = {
  new: "bg-emerald-50 text-emerald-800",
  contacted: "bg-blue-50 text-blue-800",
  closed: "bg-slate-100 text-slate-600",
};

export default async function AdminLeads() {
  await connectDB();
  const rows = plain(await Lead.find().sort({ createdAt: -1 }).lean()) as LeadRow[];
  const newCount = rows.filter((lead) => lead.status === "new").length;

  return (
    <div>
      <div className="mb-6 flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold">Leads</h1>
          <p className="mt-1 text-sm text-slate-600">Contact form submissions and customer enquiries.</p>
        </div>
        <p className="text-sm text-slate-600"><span className="font-semibold text-ink">{rows.length}</span> total · <span className="font-semibold text-emerald-800">{newCount}</span> new</p>
      </div>

      <div className="card overflow-x-auto">
        <table className="w-full min-w-[820px] text-left text-sm">
          <thead className="border-b border-chrome bg-porcelain text-slate-600">
            <tr>
              <th className="px-4 py-3 font-medium">Received</th>
              <th className="px-4 py-3 font-medium">Contact</th>
              <th className="px-4 py-3 font-medium">Topic</th>
              <th className="px-4 py-3 font-medium">Message</th>
              <th className="px-4 py-3 font-medium">Status</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((lead) => (
              <tr key={lead._id} className="border-b border-chrome/50 align-top last:border-0 hover:bg-porcelain/60">
                <td className="whitespace-nowrap px-4 py-3 text-xs text-slate-600">{new Date(lead.createdAt).toLocaleString("en-IN", { dateStyle: "medium", timeStyle: "short" })}</td>
                <td className="px-4 py-3">
                  <p className="font-medium">{lead.name || "Name not provided"}</p>
                  <a href={`mailto:${lead.email}`} className="text-xs text-enamel-dark underline underline-offset-2">{lead.email}</a>
                </td>
                <td className="px-4 py-3 text-xs">{lead.topic || "General enquiry"}</td>
                <td className="max-w-md px-4 py-3">
                  <details className="group">
                    <summary className="max-w-md cursor-pointer list-none text-xs text-slate-700 [&::-webkit-details-marker]:hidden">
                      <span className="line-clamp-2">{lead.message}</span>
                      <span className="mt-1 inline-block text-[11px] font-medium text-enamel-dark underline underline-offset-2 group-open:hidden">Read full message</span>
                    </summary>
                    <p className="mt-2 whitespace-pre-wrap text-xs leading-5 text-slate-700">{lead.message}</p>
                  </details>
                </td>
                <td className="px-4 py-3"><span className={`rounded-full px-2.5 py-1 text-[11px] font-semibold capitalize ${statusClass[lead.status]}`}>{lead.status}</span></td>
              </tr>
            ))}
            {!rows.length && <tr><td colSpan={5} className="px-4 py-12 text-center text-slate-500">No leads yet. New contact form submissions will appear here.</td></tr>}
          </tbody>
        </table>
      </div>
    </div>
  );
}
