"use client";
// Unit of measure picker used by the item form and every line-item table:
// the built-in units plus the account's own. "+ Add unit" shows only to users
// given the Units of Measure feature; the API enforces the same.
import React, { useEffect, useState } from "react";
import { Button, Dialog, DialogActions, DialogContent, DialogTitle, MenuItem, Select, TextField, Typography } from "@mui/material";
import apiService from "../../services/axiosService";
import { usePermissions } from "../../services/PermissionProvider";

const BUILT_IN = [
  { value: "pcs", label: "Pieces" },
  { value: "kg", label: "Kilograms" },
  { value: "ltr", label: "Liters" },
  { value: "box", label: "Box" },
];
const ADD = "__add_unit__";

type Unit = { value: string; label: string };
const toUnit = (u: any): Unit => ({ value: u.value, label: u.code ? `${u.name} (${u.code})` : u.name });

// One request shared by every picker on the page, per signed-in user.
let cache: { token: string | null; units: Unit[]; request?: Promise<void> } = { token: null, units: [] };
const listeners = new Set<() => void>();
const publish = (units: Unit[]) => {
  cache.units = units;
  listeners.forEach((l) => l());
};
const loadUnits = () => {
  const token = localStorage.getItem("token");
  if (cache.token === token && cache.request) return;
  cache = { token, units: [] };
  cache.request = apiService({ method: "GET", url: "/api/v1/units" })
    .then((res: any) => publish((res.data?.data || []).map(toUnit)))
    .catch(() => {
      cache.request = undefined; // try again next time; built-ins still work
    });
};

function useUnits() {
  const [, setTick] = useState(0);
  useEffect(() => {
    const listener = () => setTick((n) => n + 1);
    listeners.add(listener);
    loadUnits();
    listener();
    return () => {
      listeners.delete(listener);
    };
  }, []);
  return cache.units;
}

export default function UnitSelect({ value, onChange, name, sx }: { value?: string; onChange: (value: string) => void; name?: string; sx?: any }) {
  const custom = useUnits();
  const canAdd = usePermissions()?.can("units", "create");
  const [open, setOpen] = useState(false);
  const [unitName, setUnitName] = useState("");
  const [code, setCode] = useState("");
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  const options = [...BUILT_IN, ...custom];
  // A unit saved earlier (or imported) still shows even if it's not in the list.
  if (value && !options.some((o) => o.value === value)) options.push({ value, label: value });

  const close = () => {
    setOpen(false);
    setUnitName("");
    setCode("");
    setError("");
  };

  const save = async () => {
    setSaving(true);
    setError("");
    try {
      const res: any = await apiService({ method: "POST", url: "/api/v1/units", data: { name: unitName, code } });
      const unit = toUnit(res.data.data);
      publish([...cache.units, unit]);
      onChange(unit.value);
      close();
    } catch (err: any) {
      setError(err?.message || "Couldn't add the unit");
    } finally {
      setSaving(false);
    }
  };

  return (
    <>
      <Select
        name={name}
        value={value || ""}
        displayEmpty
        size="small"
        fullWidth
        inputProps={{ "aria-label": "Unit" }}
        onChange={(e) => (e.target.value === ADD ? setOpen(true) : onChange(String(e.target.value)))}
        renderValue={(v) => options.find((o) => o.value === v)?.label || <span style={{ color: "#94a3b8" }}>Unit</span>}
        sx={sx}
      >
        <MenuItem value="">
          <em>None</em>
        </MenuItem>
        {options.map((o) => (
          <MenuItem key={o.value} value={o.value}>
            {o.label}
          </MenuItem>
        ))}
        {canAdd && (
          <MenuItem value={ADD} sx={{ color: "#408dfb" }}>
            + Add unit
          </MenuItem>
        )}
      </Select>
      <Dialog open={open} onClose={close} maxWidth="xs" fullWidth>
        <DialogTitle>Add unit</DialogTitle>
        <DialogContent onKeyDown={(e) => e.stopPropagation()}>
          <TextField autoFocus fullWidth size="small" margin="dense" label="Name (e.g. Bundle)" value={unitName}
            onChange={(e) => setUnitName(e.target.value)} inputProps={{ maxLength: 30 }} />
          <TextField fullWidth size="small" margin="dense" label="Short code (optional, e.g. bdl)" value={code}
            onChange={(e) => setCode(e.target.value)} inputProps={{ maxLength: 10 }} />
          {error && <Typography color="error" variant="body2">{error}</Typography>}
        </DialogContent>
        <DialogActions>
          <Button type="button" onClick={close}>Cancel</Button>
          <Button type="button" variant="contained" disabled={saving || !unitName.trim()} onClick={save}>Save</Button>
        </DialogActions>
      </Dialog>
    </>
  );
}
