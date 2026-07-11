import { AdminLayout, Badge } from "@/components/AdminLayout";
import { areas, categories, cities, storeRequests } from "@/lib/mockData";

const statuses = [
  "جديد",
  "قيد الدراسة",
  "مُعيّن لمندوب",
  "تم التواصل",
  "مهتم",
  "تم تحويله إلى مسودة متجر",
  "تمت الإضافة",
  "مكرر",
  "مرفوض",
];
const staff = ["سالم", "منى", "أحمد", "سارة"];

export default function StoreRequestsPage() {
  return (
    <AdminLayout title="طلبات المتاجر" eyebrow="مسار المبيعات">
      <div className="grid">
        <section className="card">
          <div className="compact-filters">
            <label className="field">
              <span>الحالة</span>
              <select defaultValue="جديد">
                {statuses.map((status) => (
                  <option key={status}>{status}</option>
                ))}
              </select>
            </label>
            <label className="field">
              <span>الفئة</span>
              <select>
                {categories.map((category) => (
                  <option key={category}>{category}</option>
                ))}
              </select>
            </label>
            <label className="field">
              <span>المدينة</span>
              <select>
                {cities.map((city) => (
                  <option key={city}>{city}</option>
                ))}
              </select>
            </label>
            <label className="field">
              <span>المنطقة</span>
              <select>
                {areas.map((area) => (
                  <option key={area}>{area}</option>
                ))}
              </select>
            </label>
            <label className="field">
              <span>المسؤول</span>
              <select>
                {staff.map((person) => (
                  <option key={person}>{person}</option>
                ))}
              </select>
            </label>
            <label className="field">
              <span>الأولوية</span>
              <select>
                <option>مرتفع</option>
                <option>متوسط</option>
                <option>منخفض</option>
              </select>
            </label>
          </div>
        </section>

        <section className="pipeline-grid">
          {storeRequests.map(
            ([
              name,
              category,
              city,
              area,
              count,
              last,
              social,
              phone,
              status,
              assignee,
              priority,
              lastNote,
            ]) => (
              <article className="operation-card request-card" key={name}>
                <div className="card-head">
                  <div>
                    <h2>{name}</h2>
                    <p className="meta-line">
                      {category} · {city} · {area}
                    </p>
                  </div>
                  <Badge value={`${count} طلب`} />
                </div>

                <div className="badge-row">
                  <Badge value={priority} />
                  <Badge value={status} />
                  <span className="mini-badge">المندوب: {assignee}</span>
                </div>

                <div className="compact-info">
                  <p>آخر ملاحظة: {lastNote}</p>
                  <p>آخر تحديث: {last}</p>
                  <p>تواصل: {phone || social || "غير متوفر"}</p>
                </div>

                <div className="compact-actions">
                  <button className="primary-button small-button">
                    تحويل إلى مسودة متجر
                  </button>
                  <button className="button small-button">تعيين لمندوب</button>
                  <button className="button small-button">إضافة ملاحظة</button>
                  <button className="button small-button">تم التواصل</button>
                  <button className="button small-button">دمج كمكرر</button>
                  <button className="danger-button small-button">رفض</button>
                </div>
              </article>
            ),
          )}
        </section>

        <section className="detail-grid">
          <article className="card">
            <h2>تفاصيل الطلب</h2>
            <div className="item-detail-grid">
              <div className="drawer-box">
                <h3>بيانات الطلب</h3>
                <p>مول النخيل · ملابس · قرقارش</p>
              </div>
              <div className="drawer-box">
                <h3>المستخدمون الذين طلبوا المتجر</h3>
                <p>34 مستخدماً طلبوا إضافة هذا المتجر.</p>
              </div>
              <div className="drawer-box">
                <h3>ملاحظات المبيعات</h3>
                <p>يحتاج تواصل عبر إنستغرام أولاً.</p>
              </div>
              <div className="drawer-box">
                <h3>سجل المتابعة</h3>
                <p>تم فتح الطلب اليوم، ولم يتم التواصل بعد.</p>
              </div>
            </div>
          </article>
          <aside className="card compact-side-card">
            <h2>تحويل إلى متجر</h2>
            <p className="helper">
              التحويل ينشئ مسودة متجر داخلية ولا ينشرها للمستخدمين بعد.
            </p>
            <button className="primary-button">تحويل إلى متجر</button>
          </aside>
        </section>
      </div>
    </AdminLayout>
  );
}
