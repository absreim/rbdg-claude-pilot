import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
// The precompiled stylesheet, as most apps will use it...
import 'react-bootstrap-data-grid/styles.css';
// ...and the SCSS source, compiled with this app's Bootstrap variables.
import './theme.scss';
import './theme-pkg.scss';
import { DataGrid, type GridColDef } from 'react-bootstrap-data-grid';

interface Planet {
  id: number;
  name: string;
  moons: number;
  habitable: boolean;
}

// Same data as examples/nextjs, so one browser spec covers both apps.
const rows: Planet[] = [
  { id: 1, name: 'Mercury', moons: 0, habitable: false },
  { id: 2, name: 'Venus', moons: 0, habitable: false },
  { id: 3, name: 'Earth', moons: 1, habitable: true },
  { id: 4, name: 'Mars', moons: 2, habitable: false },
  { id: 5, name: 'Jupiter', moons: 95, habitable: false },
  { id: 6, name: 'Saturn', moons: 146, habitable: false },
];

const columns: GridColDef<Planet>[] = [
  { field: 'name', headerName: 'Planet', flex: 1 },
  { field: 'moons', headerName: 'Moons', type: 'number' },
  { field: 'habitable', headerName: 'Habitable', type: 'boolean', align: 'center' },
];

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <main className="container py-4">
      <h1 className="h3">Planets</h1>
      <DataGrid aria-label="Planets" rows={rows} columns={columns} checkboxSelection striped />
    </main>
  </StrictMode>,
);
