import { useState, useEffect, useRef } from "react";
import { useNavigate } from "react-router-dom";
import { createSlots } from "../services/api";
import { getStoredUser } from "../hooks/useAuth";
import PageLayout from "../components/layout/PageLayout";
import PageHeader from "../components/common/PageHeader";
import Card from "../components/common/Card";
import Input from "../components/common/Input";
import Select from "../components/common/Select";
import Button from "../components/common/Button";
import AlertBanner from "../components/common/AlertBanner";

const EMPTY = {
  slotType: "",
  length: "",
  breadth: "",
  height: "",
  numberOfSlots: "",
};

const SLOT_CONVENTIONS = [
  {
    type: "Large",
    prefix: "A",
    cardCls: "bg-violet-50 border-violet-200",
    textCls: "text-violet-700",
  },
  {
    type: "Medium",
    prefix: "B",
    cardCls: "bg-amber-50 border-amber-200",
    textCls: "text-amber-800",
  },
  {
    type: "Small",
    prefix: "C",
    cardCls: "bg-sky-50 border-sky-200",
    textCls: "text-sky-700",
  },
];

export default function AddSlots() {
  const navigate = useNavigate();
  const alertTimer = useRef(null);
  const [form, setForm] = useState(EMPTY);
  const [saving, setSaving] = useState(false);
  const [alert, setAlert] = useState({ msg: "", type: "" });

  useEffect(() => {
    const user = getStoredUser();
    if (!user) navigate("/login");
    return () => {
      if (alertTimer.current) clearTimeout(alertTimer.current);
    };
  }, [navigate]);

  function showAlert(msg, type) {
    setAlert({ msg, type });
    if (alertTimer.current) clearTimeout(alertTimer.current);
    alertTimer.current = setTimeout(() => setAlert({ msg: "", type: "" }), 5000);
  }

  function handleChange(e) {
    setForm((prev) => ({ ...prev, [e.target.name]: e.target.value }));
  }

  async function handleSubmit(e) {
    e.preventDefault();
    const user = getStoredUser();
    if (!user) {
      navigate("/login");
      return;
    }

    const { slotType, length, breadth, height, numberOfSlots } = form;
    if (!["Small", "Medium", "Large"].includes(slotType)) {
      showAlert("Please select a valid slot type.", "warning");
      return;
    }
    const l = Number(length);
    const b = Number(breadth);
    const h = Number(height);
    const n = Number(numberOfSlots);

    if (
      !Number.isFinite(l) ||
      l <= 0 ||
      !Number.isFinite(b) ||
      b <= 0 ||
      !Number.isFinite(h) ||
      h <= 0
    ) {
      showAlert("Length, breadth, and height must be greater than 0.", "warning");
      return;
    }
    if (!Number.isInteger(n) || n < 1) {
      showAlert("Number of slots must be a positive whole number.", "warning");
      return;
    }

    setSaving(true);
    try {
      const res = await createSlots({
        slotType,
        length: l,
        breadth: b,
        height: h,
        numberOfSlots: n,
        userEmail: user.email,
      });
      const count = res.data?.count || n;
      showAlert(
        `${count} ${slotType} slot(s) added successfully (${l} × ${b} × ${h} cm).`,
        "success"
      );
      setForm(EMPTY);
    } catch (err) {
      showAlert(
        err.response?.data?.message || "Could not connect to the backend.",
        "error"
      );
    } finally {
      setSaving(false);
    }
  }

  const computedVolume =
    form.length && form.breadth && form.height
      ? Number(form.length) * Number(form.breadth) * Number(form.height)
      : null;

  return (
    <PageLayout active="add-slots">
      <PageHeader
        label="WAREHOUSE"
        title="Add Warehouse Slots"
        description="Create new storage slots for your warehouse. Define the slot type, dimensions, and how many to add."
      />

      <AlertBanner
        msg={alert.msg}
        type={alert.type}
        onClose={() => setAlert({ msg: "", type: "" })}
      />

      <Card className="max-w-xl mb-6">
        <div className="mb-5">
          <h2 className="text-lg font-bold text-primary flex items-center gap-2">
            <span aria-hidden="true">🏭</span> New Slot Configuration
          </h2>
          <p className="text-sm text-slate-600 mt-0.5">
            Slots are grouped by type: Large (A-xx), Medium (B-xx), Small (C-xx).
          </p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <Select
            label="Slot Type"
            name="slotType"
            value={form.slotType}
            onChange={handleChange}
            placeholder="Select slot type"
            options={["Large", "Medium", "Small"]}
            required
          />

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <Input
              label="Length (cm)"
              name="length"
              type="number"
              min="0.1"
              step="any"
              value={form.length}
              onChange={handleChange}
              placeholder="cm"
              required
            />
            <Input
              label="Breadth (cm)"
              name="breadth"
              type="number"
              min="0.1"
              step="any"
              value={form.breadth}
              onChange={handleChange}
              placeholder="cm"
              required
            />
            <Input
              label="Height (cm)"
              name="height"
              type="number"
              min="0.1"
              step="any"
              value={form.height}
              onChange={handleChange}
              placeholder="cm"
              required
            />
          </div>

          {computedVolume !== null && Number.isFinite(computedVolume) && (
            <div className="px-3.5 py-2.5 rounded-lg bg-slate-50 border border-slate-200 text-[13px] text-slate-600">
              Volume per slot:{" "}
              <strong className="text-primary tabular-nums">
                {computedVolume.toLocaleString()} cm³
              </strong>
            </div>
          )}

          <Input
            label="Number of Slots"
            name="numberOfSlots"
            type="number"
            min="1"
            step="1"
            value={form.numberOfSlots}
            onChange={handleChange}
            placeholder="e.g. 5"
            required
          />

          <div className="pt-1">
            <Button type="submit" fullWidth loading={saving}>
              {saving ? "Saving Slots..." : "Add Slots"}
            </Button>
          </div>
        </form>
      </Card>

      <Card>
        <div className="mb-4">
          <h2 className="text-lg font-bold text-primary flex items-center gap-2">
            <span aria-hidden="true">ℹ️</span> Slot Naming Convention
          </h2>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          {SLOT_CONVENTIONS.map((s) => (
            <div
              key={s.type}
              className={`rounded-xl border px-5 py-4 ${s.cardCls}`}
            >
              <div className={`text-[13px] font-extrabold mb-1 ${s.textCls}`}>
                {s.type} Slots
              </div>
              <div className="text-[13px] text-slate-600">
                Prefix:{" "}
                <strong className={s.textCls}>{s.prefix}-xx</strong>
              </div>
              <div className="text-xs text-slate-500 mt-1">
                e.g. {s.prefix}-01, {s.prefix}-02...
              </div>
            </div>
          ))}
        </div>
      </Card>
    </PageLayout>
  );
}
