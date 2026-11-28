import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import Dashboard from './pages/Dashboard';

const mockReports = [
  { id: 'RPT-101', name: 'Login Test', type: 'Functional Test', executedAt: '10:00 AM', status: 'Passed' },
  { id: 'RPT-102', name: 'Checkout Flow', type: 'Integration Test', executedAt: '10:15 AM', status: 'Failed' },
  { id: 'RPT-103', name: 'Search API', type: 'Performance Test', executedAt: '10:30 AM', status: 'Passed' },
  { id: 'RPT-104', name: 'Profile Update', type: 'Functional Test', executedAt: '10:45 AM', status: 'Passed' },
];

describe('Dashboard Page', () => {
  beforeEach(() => {
    global.fetch = jest.fn();
  });

  afterEach(() => {
    jest.restoreAllMocks();
  });

  test('fetches reports and displays calculated metrics and last 3 recent activities', async () => {
    global.fetch.mockResolvedValueOnce({
      ok: true,
      json: async () => mockReports,
    });

    render(
      <MemoryRouter>
        <Dashboard />
      </MemoryRouter>
    );

    expect(screen.getByRole('heading', { name: 'Testing Dashboard' })).toBeInTheDocument();

    // Wait for dynamic stats to render: Total = 4, Passed = 3, Failed = 1, Success Rate = 75%
    expect(await screen.findByText('4')).toBeInTheDocument();
    expect(screen.getByText('3')).toBeInTheDocument();
    expect(screen.getByText('1')).toBeInTheDocument();
    expect(screen.getByText('75%')).toBeInTheDocument();

    // Recent Activity shows only the last 3 in reverse order (RPT-104, RPT-103, RPT-102)
    expect(screen.getByText('Profile Update')).toBeInTheDocument();
    expect(screen.getByText('Search API')).toBeInTheDocument();
    expect(screen.getByText('Checkout Flow')).toBeInTheDocument();
    expect(screen.queryByText('Login Test')).not.toBeInTheDocument();
  });

  test('displays error banner and offline demo fallback data when backend fetch fails', async () => {
    jest.spyOn(console, 'error').mockImplementation(() => {});
    global.fetch.mockRejectedValueOnce(new Error('Network Error'));

    render(
      <MemoryRouter>
        <Dashboard />
      </MemoryRouter>
    );

    expect(
      await screen.findByText(/Could not connect to backend server\. Showing offline demo data\./i)
    ).toBeInTheDocument();

    // Fallback data has 4 reports (3 Passed, 1 Failed -> 75%)
    expect(screen.getByText('75%')).toBeInTheDocument();
    expect(screen.getByText('Student Profile Update')).toBeInTheDocument();
    expect(screen.getByText('User Registration Test')).toBeInTheDocument();
    expect(screen.getByText('API Performance Test')).toBeInTheDocument();
  });

  test('displays empty state when backend returns no reports', async () => {
    global.fetch.mockResolvedValueOnce({
      ok: true,
      json: async () => [],
    });

    render(
      <MemoryRouter>
        <Dashboard />
      </MemoryRouter>
    );

    expect(await screen.findByText('No recent test activity found.')).toBeInTheDocument();
    expect(screen.getByText('0%')).toBeInTheDocument();
  });

  test('renders quick action links with correct routes', async () => {
    global.fetch.mockResolvedValueOnce({
      ok: true,
      json: async () => [],
    });

    render(
      <MemoryRouter>
        <Dashboard />
      </MemoryRouter>
    );

    await screen.findByText('No recent test activity found.');

    expect(screen.getByRole('link', { name: /\+ New Test/i })).toHaveAttribute('href', '/test-runner');
    expect(screen.getByRole('link', { name: /Run a Test/i })).toHaveAttribute('href', '/test-runner');
    expect(screen.getByRole('link', { name: /View Reports/i })).toHaveAttribute('href', '/reports');
    expect(screen.getByRole('link', { name: /View Background Tasks/i })).toHaveAttribute('href', '/background-tasks');
    expect(screen.getByRole('link', { name: /View All/i })).toHaveAttribute('href', '/reports');
  });
});
