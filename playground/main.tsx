import 'bootstrap/dist/css/bootstrap.min.css';
import '../src/styles/data-grid.css';

import { StrictMode, useEffect, useMemo, useState } from 'react';
import { createRoot } from 'react-dom/client';
import {
  DataGrid,
  type BootstrapThemeColor,
  type GridColDef,
  type GridDensity,
  type GridPaginationModel,
  type GridRowSelectionModel,
  type GridSortModel,
} from '../src';
import { makeEmployees, type Employee } from './data';

const employees = makeEmployees(237);
const currency = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', maximumFractionDigits: 0 });

const deptColor: Record<string, BootstrapThemeColor> = {
  Engineering: 'primary',
  Design: 'info',
  Sales: 'success',
  Support: 'warning',
  Finance: 'secondary',
  Marketing: 'danger',
};

const columns: GridColDef<Employee, any>[] = [
  { field: 'id', headerName: 'ID', type: 'number', width: 70 },
  { field: 'name', headerName: 'Name', flex: 1, minWidth: 160 },
  { field: 'email', headerName: 'Email', flex: 1.5, minWidth: 220 },
  {
    field: 'department',
    headerName: 'Department',
    width: 140,
    // Custom cell using Bootstrap's own badge + subtle theme tokens.
    renderCell: ({ value }) => (
      <span
        className={`badge bg-${deptColor[value as string]}-subtle text-${deptColor[value as string]}-emphasis border border-${deptColor[value as string]}-subtle`}
      >
        {value as string}
      </span>
    ),
  },
  { field: 'salary', headerName: 'Salary', type: 'number', width: 120, valueFormatter: (v: number) => currency.format(v) },
  { field: 'startDate', headerName: 'Start date', type: 'date', width: 130 },
  { field: 'rating', headerName: 'Rating', type: 'number', width: 90, description: 'Last review, 0–5' },
  { field: 'remote', headerName: 'Remote', type: 'boolean', width: 90, align: 'center' },
];

const variants: Array<BootstrapThemeColor | ''> = ['', 'primary', 'secondary', 'success', 'info', 'warning', 'danger', 'light', 'dark'];

function Toggle({ label, checked, onChange }: { label: string; checked: boolean; onChange: (v: boolean) => void }) {
  const id = `toggle-${label.replace(/\s/g, '-').toLowerCase()}`;
  return (
    <div className="form-check form-switch">
      <input className="form-check-input" type="checkbox" role="switch" id={id} checked={checked} onChange={(e) => onChange(e.target.checked)} />
      <label className="form-check-label" htmlFor={id}>
        {label}
      </label>
    </div>
  );
}

/** Simulates a server: sorting and paging happen "remotely" with latency. */
function ServerSideExample() {
  const [sortModel, setSortModel] = useState<GridSortModel>([]);
  const [paginationModel, setPaginationModel] = useState<GridPaginationModel>({ page: 0, pageSize: 10 });
  const [rows, setRows] = useState<Employee[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setLoading(true);
    const t = setTimeout(() => {
      const sorted = [...employees];
      const s = sortModel[0];
      if (s) {
        const dir = s.sort === 'asc' ? 1 : -1;
        sorted.sort((a, b) => {
          const va = a[s.field as keyof Employee] ?? -Infinity;
          const vb = b[s.field as keyof Employee] ?? -Infinity;
          return (va < vb ? -1 : va > vb ? 1 : 0) * dir;
        });
      }
      const start = paginationModel.page * paginationModel.pageSize;
      setRows(sorted.slice(start, start + paginationModel.pageSize));
      setLoading(false);
    }, 600);
    return () => clearTimeout(t);
  }, [sortModel, paginationModel]);

  return (
    <DataGrid
      aria-label="Employees (server-side)"
      rows={rows}
      columns={columns.slice(0, 6)}
      loading={loading}
      sortingMode="server"
      paginationMode="server"
      rowCount={employees.length}
      sortModel={sortModel}
      onSortModelChange={setSortModel}
      paginationModel={paginationModel}
      onPaginationModelChange={setPaginationModel}
      pageSizeOptions={[5, 10, 20]}
      disableMultipleColumnsSorting
    />
  );
}

function App() {
  const [theme, setTheme] = useState<'light' | 'dark'>('light');
  const [density, setDensity] = useState<GridDensity>('standard');
  const [variant, setVariant] = useState<BootstrapThemeColor | ''>('');
  const [striped, setStriped] = useState(false);
  const [bordered, setBordered] = useState(false);
  const [hover, setHover] = useState(true);
  const [checkboxSelection, setCheckboxSelection] = useState(true);
  const [loading, setLoading] = useState(false);
  const [empty, setEmpty] = useState(false);
  const [fixedHeight, setFixedHeight] = useState(true);
  const [selection, setSelection] = useState<GridRowSelectionModel>([]);

  useEffect(() => {
    document.documentElement.dataset.bsTheme = theme;
  }, [theme]);

  const rows = useMemo(() => (empty ? [] : employees), [empty]);

  return (
    <div className="container-xl py-4">
      <header className="d-flex flex-wrap align-items-center justify-content-between gap-2 mb-3">
        <div>
          <h1 className="h3 mb-0">Bootstrap Data Grid</h1>
          <p className="text-body-secondary mb-0">React + Bootstrap 5.3 design tokens · flexbox layout</p>
        </div>
        <div className="btn-group" role="group" aria-label="Color mode">
          {(['light', 'dark'] as const).map((t) => (
            <button key={t} type="button" className={`btn btn-sm ${theme === t ? 'btn-primary' : 'btn-outline-primary'}`} onClick={() => setTheme(t)}>
              {t === 'light' ? 'Light' : 'Dark'}
            </button>
          ))}
        </div>
      </header>

      <div className="card mb-3">
        <div className="card-body d-flex flex-wrap gap-3 align-items-center">
          <div className="d-flex align-items-center gap-2">
            <label htmlFor="density" className="form-label mb-0">
              Density
            </label>
            <select id="density" className="form-select form-select-sm w-auto" value={density} onChange={(e) => setDensity(e.target.value as GridDensity)}>
              <option value="compact">Compact</option>
              <option value="standard">Standard</option>
              <option value="comfortable">Comfortable</option>
            </select>
          </div>
          <div className="d-flex align-items-center gap-2">
            <label htmlFor="variant" className="form-label mb-0">
              Variant
            </label>
            <select id="variant" className="form-select form-select-sm w-auto" value={variant} onChange={(e) => setVariant(e.target.value as BootstrapThemeColor | '')}>
              {variants.map((v) => (
                <option key={v} value={v}>
                  {v || 'Default'}
                </option>
              ))}
            </select>
          </div>
          <Toggle label="Striped" checked={striped} onChange={setStriped} />
          <Toggle label="Bordered" checked={bordered} onChange={setBordered} />
          <Toggle label="Hover" checked={hover} onChange={setHover} />
          <Toggle label="Checkboxes" checked={checkboxSelection} onChange={setCheckboxSelection} />
          <Toggle label="Fixed height" checked={fixedHeight} onChange={setFixedHeight} />
          <Toggle label="Loading" checked={loading} onChange={setLoading} />
          <Toggle label="No rows" checked={empty} onChange={setEmpty} />
        </div>
      </div>

      <DataGrid
        aria-label="Employees"
        rows={rows}
        columns={columns}
        density={density}
        variant={variant || undefined}
        striped={striped}
        bordered={bordered}
        hover={hover}
        loading={loading}
        checkboxSelection={checkboxSelection}
        rowSelectionModel={selection}
        onRowSelectionModelChange={setSelection}
        isRowSelectable={({ row }) => row.department !== 'Finance'}
        defaultSortModel={[{ field: 'name', sort: 'asc' }]}
        style={fixedHeight ? { height: 520 } : undefined}
      />
      <p className="small text-body-secondary mt-2">
        Selected IDs: {selection.length ? selection.slice(0, 20).join(', ') + (selection.length > 20 ? '…' : '') : 'none'} · Finance rows are not
        selectable · Shift+click headers to multi-sort · Arrow keys, Home/End, PageUp/PageDown, Space, Enter
      </p>

      <h2 className="h5 mt-4">Server-side sorting &amp; pagination</h2>
      <ServerSideExample />
    </div>
  );
}

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
