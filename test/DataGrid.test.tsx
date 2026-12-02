import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useState } from 'react';
import { describe, expect, it, vi } from 'vitest';
import { DataGrid, type GridColDef, type GridRowSelectionModel } from '../src';

interface Person {
  id: number;
  name: string;
  age: number;
  active: boolean;
}

const people: Person[] = Array.from({ length: 30 }, (_, i) => ({
  id: i + 1,
  name: `Person ${String(i + 1).padStart(2, '0')}`,
  age: 20 + ((i * 7) % 40),
  active: i % 2 === 0,
}));

const columns: GridColDef<Person>[] = [
  { field: 'name', headerName: 'Name', flex: 1 },
  { field: 'age', headerName: 'Age', type: 'number' },
  { field: 'active', headerName: 'Active', type: 'boolean', sortable: false },
];

const bodyRows = () => screen.getAllByRole('row').slice(1);
const firstCellTexts = () => bodyRows().map((r) => within(r).getAllByRole('gridcell')[0]!.textContent);

describe('DataGrid', () => {
  it('renders an accessible grid with headers and the first page', () => {
    render(<DataGrid rows={people} columns={columns} aria-label="People" />);
    const grid = screen.getByRole('grid', { name: 'People' });
    expect(grid).toHaveAttribute('aria-rowcount', '31');
    expect(grid).toHaveAttribute('aria-colcount', '3');
    expect(screen.getAllByRole('columnheader').map((h) => h.textContent)).toEqual(['Name', 'Age', 'Active']);
    expect(bodyRows()).toHaveLength(25);
    expect(screen.getByText('1–25 of 30')).toBeInTheDocument();
    // Number column is end-aligned; boolean renders an icon plus accessible text.
    const firstRow = within(bodyRows()[0]!).getAllByRole('gridcell');
    expect(firstRow[1]).toHaveClass('bsdg-align-end');
    expect(firstRow[2]).toHaveTextContent('Yes');
  });

  it('sorts by header click, cycling asc → desc → none, and reflects aria-sort', async () => {
    const user = userEvent.setup();
    render(<DataGrid rows={people.slice(0, 3)} columns={columns} pagination={false} />);
    const nameHeader = screen.getByRole('columnheader', { name: /Name/ });
    expect(nameHeader).toHaveAttribute('aria-sort', 'none');
    await user.click(nameHeader);
    expect(nameHeader).toHaveAttribute('aria-sort', 'ascending');
    expect(firstCellTexts()).toEqual(['Person 01', 'Person 02', 'Person 03']);
    await user.click(nameHeader);
    expect(nameHeader).toHaveAttribute('aria-sort', 'descending');
    expect(firstCellTexts()).toEqual(['Person 03', 'Person 02', 'Person 01']);
    await user.click(nameHeader);
    expect(nameHeader).toHaveAttribute('aria-sort', 'none');
    // Non-sortable column: no aria-sort and clicking does nothing.
    const active = screen.getByRole('columnheader', { name: /Active/ });
    expect(active).not.toHaveAttribute('aria-sort');
  });

  it('supports multi-column sorting with Shift+click', async () => {
    const user = userEvent.setup();
    const onSort = vi.fn();
    const rows = [
      { id: 1, name: 'B', age: 1, active: true },
      { id: 2, name: 'A', age: 2, active: true },
      { id: 3, name: 'A', age: 1, active: true },
    ];
    render(<DataGrid rows={rows} columns={columns} onSortModelChange={onSort} />);
    await user.click(screen.getByRole('columnheader', { name: /Name/ }));
    await user.keyboard('{Shift>}');
    await user.click(screen.getByRole('columnheader', { name: /Age/ }));
    await user.keyboard('{/Shift}');
    expect(onSort).toHaveBeenLastCalledWith([
      { field: 'name', sort: 'asc' },
      { field: 'age', sort: 'asc' },
    ]);
    expect(bodyRows().map((r) => r.dataset.id)).toEqual(['3', '2', '1']);
  });

  it('paginates and changes page size', async () => {
    const user = userEvent.setup();
    const onPage = vi.fn();
    render(<DataGrid rows={people} columns={columns} onPaginationModelChange={onPage} pageSizeOptions={[10, 25]} />);
    await user.click(screen.getByRole('button', { name: 'Next page' }));
    expect(onPage).toHaveBeenLastCalledWith({ page: 1, pageSize: 25 });
    expect(bodyRows()).toHaveLength(5);
    expect(screen.getByText('26–30 of 30')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Next page' })).toBeDisabled();
    expect(screen.getByRole('button', { name: 'Go to page 2' })).toHaveAttribute('aria-current', 'page');

    // Changing page size keeps the first visible row (26) in view → page index 2 at size 10.
    await user.selectOptions(screen.getByLabelText('Rows per page:'), '10');
    expect(onPage).toHaveBeenLastCalledWith({ page: 2, pageSize: 10 });
    expect(screen.getByText('21–30 of 30')).toBeInTheDocument();
    // aria-rowindex is absolute across pages (header is 1).
    expect(bodyRows()[0]).toHaveAttribute('aria-rowindex', '22');
  });

  it('clamps the page when rows shrink', () => {
    const { rerender } = render(
      <DataGrid rows={people} columns={columns} defaultPaginationModel={{ page: 2, pageSize: 10 }} />,
    );
    expect(screen.getByText('21–30 of 30')).toBeInTheDocument();
    rerender(<DataGrid rows={people.slice(0, 12)} columns={columns} defaultPaginationModel={{ page: 2, pageSize: 10 }} />);
    expect(screen.getByText('11–12 of 12')).toBeInTheDocument();
  });

  it('selects rows with checkboxes, Shift ranges, and select-all', async () => {
    const user = userEvent.setup();
    const onSel = vi.fn();
    render(
      <DataGrid
        rows={people.slice(0, 5)}
        columns={columns}
        checkboxSelection
        onRowSelectionModelChange={onSel}
        isRowSelectable={({ id }) => id !== 3}
      />,
    );
    expect(screen.getByRole('grid')).toHaveAttribute('aria-multiselectable', 'true');
    const boxes = screen.getAllByRole('checkbox', { name: 'Select row' });
    await user.click(boxes[0]!);
    expect(onSel).toHaveBeenLastCalledWith([1]);
    await user.keyboard('{Shift>}');
    await user.click(boxes[3]!);
    await user.keyboard('{/Shift}');
    // Row 3 is not selectable, so the range skips it.
    expect(onSel).toHaveBeenLastCalledWith([1, 2, 4]);
    expect(screen.getByText('3 rows selected')).toBeInTheDocument();
    expect(boxes[2]).toBeDisabled();

    const all = screen.getByRole('checkbox', { name: 'Select all rows' });
    expect(all).toHaveAttribute('aria-checked', 'mixed');
    await user.click(all);
    expect(onSel).toHaveBeenLastCalledWith([1, 2, 4, 5]);
    expect(all).toBeChecked(); // every *selectable* row is selected
    await user.click(all);
    expect(onSel).toHaveBeenLastCalledWith([]);
    expect(bodyRows()[1]).toHaveAttribute('aria-selected', 'false');
  });

  it('selects on row click: plain click replaces, Ctrl/Cmd toggles', async () => {
    const user = userEvent.setup();
    render(<DataGrid rows={people.slice(0, 3)} columns={columns} />);
    const [r1, r2] = bodyRows();
    await user.click(within(r1!).getAllByRole('gridcell')[0]!);
    expect(r1).toHaveAttribute('aria-selected', 'true');
    await user.click(within(r2!).getAllByRole('gridcell')[0]!);
    expect(r1).toHaveAttribute('aria-selected', 'false');
    expect(r2).toHaveAttribute('aria-selected', 'true');
    await user.keyboard('{Control>}');
    await user.click(within(r2!).getAllByRole('gridcell')[0]!);
    await user.keyboard('{/Control}');
    expect(r2).toHaveAttribute('aria-selected', 'false');
  });

  it('respects a controlled selection model', async () => {
    const user = userEvent.setup();
    function Controlled() {
      const [sel, setSel] = useState<GridRowSelectionModel>([2]);
      return (
        <>
          <DataGrid rows={people.slice(0, 3)} columns={columns} checkboxSelection rowSelectionModel={sel} onRowSelectionModelChange={setSel} />
          <output>{sel.join(',')}</output>
        </>
      );
    }
    render(<Controlled />);
    expect(bodyRows()[1]).toHaveAttribute('aria-selected', 'true');
    await user.click(screen.getAllByRole('checkbox', { name: 'Select row' })[0]!);
    expect(document.querySelector('output')).toHaveTextContent('2,1');
    expect(bodyRows()[0]).toHaveAttribute('aria-selected', 'true');
  });

  it('supports keyboard navigation with a single tab stop', async () => {
    const user = userEvent.setup();
    const onSort = vi.fn();
    render(<DataGrid rows={people.slice(0, 3)} columns={columns} checkboxSelection onSortModelChange={onSort} />);
    const tabbable = () => screen.getByRole('grid').querySelectorAll('[tabindex="0"]');
    expect(tabbable()).toHaveLength(1);

    await user.tab();
    expect(document.activeElement).toBe(screen.getByRole('columnheader', { name: 'Select all rows' }));
    await user.keyboard('{ArrowRight}');
    expect(document.activeElement).toBe(screen.getByRole('columnheader', { name: /Name/ }));
    await user.keyboard('{Enter}');
    expect(onSort).toHaveBeenLastCalledWith([{ field: 'name', sort: 'asc' }]);
    await user.keyboard('{ArrowDown}{ArrowDown}');
    expect(document.activeElement).toHaveTextContent('Person 02');
    await user.keyboard(' ');
    expect(bodyRows()[1]).toHaveAttribute('aria-selected', 'true');
    await user.keyboard('{End}');
    expect(document.activeElement).toHaveAttribute('data-field', 'active');
    await user.keyboard('{Control>}{End}{/Control}');
    expect(document.activeElement).toHaveAttribute('data-bsdg-cell', '3:3');
    await user.keyboard('{Control>}{Home}{/Control}');
    expect(document.activeElement).toHaveAttribute('data-bsdg-cell', '1:0');
    // Tab stop follows focus; Tab leaves the grid.
    expect(tabbable()).toHaveLength(1);
    // Tab leaves the cells for the footer's first enabled control.
    await user.tab();
    expect(document.activeElement).toBe(screen.getByLabelText('Rows per page:'));
  });

  it('shows no-rows and loading overlays', () => {
    const { rerender } = render(<DataGrid rows={[]} columns={columns} />);
    expect(screen.getByText('No rows')).toBeInTheDocument();
    rerender(<DataGrid rows={[]} columns={columns} loading localeText={{ loading: 'Fetching' }} />);
    expect(screen.getByRole('status')).toHaveTextContent('Fetching');
    expect(screen.getByRole('grid')).toHaveAttribute('aria-busy', 'true');
    expect(screen.queryByText('No rows')).not.toBeInTheDocument();
  });

  it('server-side modes: does not sort or slice, uses rowCount', async () => {
    const user = userEvent.setup();
    const onSort = vi.fn();
    const pageRows = people.slice(25, 30);
    render(
      <DataGrid
        rows={pageRows}
        columns={columns}
        sortingMode="server"
        paginationMode="server"
        rowCount={1000}
        paginationModel={{ page: 5, pageSize: 5 }}
        onSortModelChange={onSort}
      />,
    );
    expect(screen.getByText('26–30 of 1000')).toBeInTheDocument();
    await user.click(screen.getByRole('columnheader', { name: /Age/ }));
    expect(onSort).toHaveBeenCalledWith([{ field: 'age', sort: 'asc' }]);
    // Order unchanged: the server owns sorting.
    expect(bodyRows().map((r) => r.dataset.id)).toEqual(['26', '27', '28', '29', '30']);
  });

  it('supports custom renderers, formatters, and class hooks', () => {
    render(
      <DataGrid
        rows={people.slice(0, 2)}
        columns={[
          { field: 'name', renderCell: ({ value }) => <strong>{String(value)}</strong> },
          { field: 'age', valueFormatter: (v) => `${v} yrs`, cellClassName: 'age-cell' },
          { field: 'label', valueGetter: (r: Person) => r.name.toUpperCase(), renderHeader: () => <em>Upper</em> },
        ]}
        getRowClassName={({ rowIndex }) => (rowIndex === 0 ? 'first-row' : undefined)}
        variant="primary"
        density="compact"
        striped
        bordered
      />,
    );
    expect(screen.getByText('Person 01').tagName).toBe('STRONG');
    expect(screen.getAllByText(/yrs$/)[0]).toBeInTheDocument();
    expect(screen.getAllByText(/yrs$/)[0]!.closest('[role=gridcell]')).toHaveClass('age-cell');
    expect(screen.getByText('PERSON 01')).toBeInTheDocument();
    expect(screen.getByText('Upper').tagName).toBe('EM');
    expect(bodyRows()[0]).toHaveClass('first-row');
    expect(screen.getByRole('grid')).toHaveClass('bsdg-variant-primary', 'bsdg-density-compact', 'bsdg-striped', 'bsdg-bordered');
  });
});
