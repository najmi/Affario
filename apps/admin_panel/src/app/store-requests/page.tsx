"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { AdminLayout, Badge } from "@/components/AdminLayout";
import {
  adminApi,
  OpsReference,
  OpsSubmission,
  readAdminSession,
} from "@/lib/api";

const statuses = ["new", "contacted", "interested", "onboarded", "not_interested"] as const;
const statusLabels: Record<string, string> = {
  new: "جديد",
  contacted: "تم التواصل",
  interested: "مهتم",
  onboarded: "تم الانضمام",
  not_interested: "غير مهتم",
};
const unavailable = "غير متوفر";

const searchAliasGroups = [
  ["مقهي", "مقاهي", "كافيه", "كافي"],
  ["مطعم", "مطاعم"],
  ["صيدليه", "صيدليات"],
  ["قرطاسيه", "مكتبه", "مكتبات"],
  ["حلويات", "مخبز", "مخابز"],
] as const;

const arabicSearchAliases = new Map<string, readonly string[]>(
  searchAliasGroups.flatMap((group) => group.map((term) => [term, group] as const)),
);

function normalizeArabicSearchText(value: string) {
  return value
    .toLocaleLowerCase()
    .replace(/[\u0610-\u061A\u064B-\u065F\u0670\u06D6-\u06ED]/g, "")
    .replace(/ـ/g, "")
    .replace(/[أإآ]/g, "ا")
    .replace(/ى/g, "ي")
    .replace(/ة/g, "ه")
    .replace(/[^\p{L}\p{N}]+/gu, " ")
    .trim()
    .replace(/\s+/g, " ");
}

function matchesArabicLeadSearch(query: string, searchable: string) {
  const normalizedQuery = normalizeArabicSearchText(query);
  if (!normalizedQuery) return true;
  const searchableTokens = new Set(normalizeArabicSearchText(searchable).split(" "));
  return normalizedQuery.split(" ").every((token) => {
    const alternatives = arabicSearchAliases.get(token) ?? [token];
    return alternatives.some((alternative) => searchableTokens.has(alternative));
  });
}

function statusLabel(status?: string | null) {
  return statusLabels[status ?? ""] ?? "حالة سابقة";
}

function ExternalAction({ label, url }: { label: string; url?: string | null }) {
  if (!url) return null;
  return <a className="button small-button" href={url} target="_blank" rel="noreferrer">{label}</a>;
}

export default function StoreRequestsPage() {
  const [leads, setLeads] = useState<OpsSubmission[]>([]);
  const [references, setReferences] = useState<OpsReference>({ categories: [], cities: [], areas: [] });
  const [selected, setSelected] = useState<OpsSubmission | null>(null);
  const [draftStatus, setDraftStatus] = useState("");
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState("");
  const [note, setNote] = useState("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [saveMessage, setSaveMessage] = useState("");
  const [referenceWarning, setReferenceWarning] = useState(false);
  const detailRef = useRef<HTMLElement>(null);

  const resolveNames = (lead: OpsSubmission) => ({
    category: references.categories.find((item) => item.id === lead.categoryId)?.nameAr || unavailable,
    city: references.cities.find((item) => item.id === lead.cityId)?.nameAr || unavailable,
    area: references.areas.find((item) => item.id === lead.areaId)?.nameAr || unavailable,
  });

  const load = async () => {
    const session = readAdminSession();
    if (!session) {
      setError("يرجى تسجيل الدخول كمسؤول.");
      setLoading(false);
      return;
    }
    setLoading(true);
    setError("");
    const [submissionsResult, referencesResult] = await Promise.allSettled([
      adminApi.opsSubmissions(session.accessToken),
      adminApi.opsReferences(session.accessToken),
    ]);
    if (submissionsResult.status === "fulfilled") {
      const storeLeads = submissionsResult.value.filter((submission) => submission.type === "store");
      setLeads(storeLeads);
      setSelected((current) => storeLeads.find((lead) => lead.id === current?.id) ?? null);
    } else {
      setError("تعذر تحميل طلبات المتاجر.");
    }
    if (referencesResult.status === "fulfilled") {
      setReferences(referencesResult.value);
      setReferenceWarning(false);
    } else {
      setReferences({ categories: [], cities: [], areas: [] });
      setReferenceWarning(true);
    }
    setLoading(false);
  };

  useEffect(() => { void load(); }, []);

  const selectLead = (lead: OpsSubmission) => {
    setSelected(lead);
    setDraftStatus(lead.status ?? "");
    setNote(lead.internalNotes ?? "");
    setSaveMessage("");
    if (window.matchMedia("(max-width: 900px)").matches) {
      window.setTimeout(() => detailRef.current?.scrollIntoView({ behavior: "smooth", block: "start" }));
    }
  };

  const visibleLeads = useMemo(() => leads.filter((lead) => {
    const names = resolveNames(lead);
    const searchable = [lead.storeName, lead.title, names.category, names.city, names.area, lead.contactPersonName]
      .filter(Boolean).join(" ");
    return (!filter || lead.status === filter) && matchesArabicLeadSearch(query, searchable);
  }), [filter, leads, query, references]);

  const hasUnsavedChanges = Boolean(selected) && (
    draftStatus !== (selected?.status ?? "") || note !== (selected?.internalNotes ?? "")
  );

  const save = async () => {
    const session = readAdminSession();
    if (!selected || !session || saving || !hasUnsavedChanges) return;
    try {
      setSaving(true);
      await adminApi.updateOpsSubmission(session.accessToken, "store", selected.id, {
        status: draftStatus,
        internalNotes: note || undefined,
      });
      const next = { ...selected, status: draftStatus, internalNotes: note || null };
      setSelected(next);
      setLeads((items) => items.map((lead) => lead.id === next.id ? next : lead));
      setSaveMessage("تم حفظ التعديلات.");
    } catch {
      setSaveMessage("تعذر حفظ التعديلات. حاول مرة أخرى.");
    } finally {
      setSaving(false);
    }
  };

  if (loading) return <AdminLayout title="طلبات إضافة المتاجر"><p>جارٍ التحميل…</p></AdminLayout>;
  const selectedNames = selected ? resolveNames(selected) : null;

  return <AdminLayout title="طلبات إضافة المتاجر" eyebrow="متابعة المتاجر المقترحة والتواصل معها حتى الانضمام">
    <div className="grid">
      <section className="card">
        <div className="badge-row">{statuses.map((status) => <Badge key={status} value={`${statusLabels[status]}: ${leads.filter((lead) => lead.status === status).length}`} />)}</div>
        <div className="compact-filters">
          <label className="field"><span>بحث</span><input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="ابحث باسم المتجر أو المنطقة أو الفئة" /></label>
          <label className="field"><span>الحالة</span><select value={filter} onChange={(event) => setFilter(event.target.value)}><option value="">الكل</option>{statuses.map((status) => <option key={status} value={status}>{statusLabels[status]}</option>)}</select></label>
        </div>
        {error && <p className="helper">{error} <button className="button small-button" onClick={() => void load()}>إعادة المحاولة</button></p>}
        {referenceWarning && <p className="helper">تعذر تحميل أسماء الفئات والمناطق؛ تظهر القيم غير المتوفرة فقط. <button className="button small-button" onClick={() => void load()}>إعادة المحاولة</button></p>}
      </section>
      <section className="detail-grid lead-workspace">
        <div className="pipeline-grid lead-list-pane">
          {leads.length === 0 ? <article className="card">لا توجد طلبات إضافة متاجر حتى الآن.</article> : visibleLeads.length === 0 ? <article className="card">لا توجد نتائج مطابقة للفلاتر الحالية.</article> : visibleLeads.map((lead) => {
            const names = resolveNames(lead);
            const isSelected = selected?.id === lead.id;
            return <article
              className="operation-card request-card"
              key={lead.id}
              onClick={() => selectLead(lead)}
              style={isSelected ? { borderColor: "var(--primary)", background: "rgba(13, 148, 136, 0.08)", boxShadow: "inset 4px 0 0 var(--primary)" } : undefined}
            >
              <div className="card-head"><h2>{lead.storeName ?? lead.title}</h2><Badge value={statusLabel(lead.status)} /></div>
              <p className="meta-line">{names.category} · {names.area} · {names.city}</p>
              <p>طلبات: {lead.requestCount ?? 1}</p>
              {lead.contactPersonName && <p>المسؤول: {lead.contactPersonName}</p>}
              {lead.branchCount && <p>الفروع: {lead.branchCount}</p>}
            </article>;
          })}
        </div>
        <aside ref={detailRef} className="card compact-side-card lead-detail-pane">
          {!selected ? <p className="helper">اختر طلباً لعرض تفاصيله.</p> : <>
            <h2>{selected.storeName ?? selected.title}</h2>
            <h3>بيانات المتجر</h3>
            <p>الفئة: {selectedNames!.category}</p><p>المدينة: {selectedNames!.city}</p><p>المنطقة: {selectedNames!.area}</p>
            {selected.address && <p>العنوان: {selected.address}</p>}{selected.branchCount && <p>عدد الفروع: {selected.branchCount}</p>}
            <h3>التواصل</h3>
            {selected.contactPersonName && <p>المسؤول: {selected.contactPersonName}</p>}
            {selected.phone && <p><a href={`tel:${selected.phone}`} dir="ltr">{selected.phone}</a></p>}
            {selected.whatsapp && <a className="button small-button" href={`https://wa.me/${selected.whatsapp.replace(/\D/g, "")}`} target="_blank" rel="noreferrer">واتساب</a>}
            <ExternalAction label="Instagram" url={selected.instagramUrl} /><ExternalAction label="Facebook" url={selected.facebookUrl} /><ExternalAction label="Google Maps" url={selected.googleMapsUrl} />
            <h3>بيانات الاقتراح</h3><p>مرات الاقتراح: {selected.requestCount ?? 1}</p>
            {selected.latestSubmission?.source && <p>المصدر: {selected.latestSubmission.source}</p>}
            {selected.latestSubmission?.submitterName && <p>المقترح: {selected.latestSubmission.submitterName}</p>}
            {selected.latestSubmission?.submitterPhone && <p dir="ltr">{selected.latestSubmission.submitterPhone}</p>}
            <h3>المتابعة</h3>
            <label className="field"><span>ملاحظة داخلية</span><textarea value={note} onChange={(event) => { setNote(event.target.value); setSaveMessage(""); }} placeholder="لا تظهر للمستخدم" /></label>
            <label className="field"><span>الحالة</span><select value={draftStatus} onChange={(event) => { setDraftStatus(event.target.value); setSaveMessage(""); }}><option value="">حالة سابقة</option>{statuses.map((status) => <option key={status} value={status}>{statusLabels[status]}</option>)}</select></label>
            {saveMessage && <p className="helper">{saveMessage}</p>}
            <button className="button" disabled={saving || !hasUnsavedChanges} onClick={() => void save()}>{saving ? "جارٍ الحفظ..." : "حفظ التعديلات"}</button>
          </>}
        </aside>
      </section>
    </div>
  </AdminLayout>;
}
