// A Server Component: it imports the grid directly. The package's "use client"
// banner makes the grid a client boundary; rows/columns are serialisable props.
import { DataGrid, type GridColDef } from 'react-bootstrap-data-grid';

interface Planet {
  id: number;
  name: string;
  moons: number;
  habitable: boolean;
}

const rows: Planet[] = [
  { id: 1, name: 'Mercury', moons: 0, habitable: false },
  { id: 2, name: 'Venus', moons: 0, habitable: false },
  { id: 3, name: 'Earth', moons: 1, habitable: true },
  { id: 4, name: 'Mars', moons: 2, habitable: false },
  { id: 5, name: 'Jupiter', moons: 95, habitable: false },
  { id: 6, name: 'Saturn', moons: 146, habitable: false },
];

// No functions here: Server → Client props must be serialisable.
const columns: GridColDef<Planet>[] = [
  { field: 'name', headerName: 'Planet', flex: 1 },
  { field: 'moons', headerName: 'Moons', type: 'number' },
  { field: 'habitable', headerName: 'Habitable', type: 'boolean', align: 'center' },
];

export default function Page() {
  return (
    <main className="container py-4">
      <h1 className="h3">Planets</h1>
      <DataGrid aria-label="Planets" rows={rows} columns={columns} checkboxSelection striped />
    </main>
  );
}
