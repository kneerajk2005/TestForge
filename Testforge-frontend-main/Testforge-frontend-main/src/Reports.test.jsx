import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import Reports from './pages/Reports';

const mockReports = [
  {
    id: 'RPT-101',
    name: 'Auth Endpoint Test',
    type: 'Functional Testing',
    targetUrl: 'https://example.com',
    executedAt: '28 Nov 2026',
    status: 'Passed',
    method: 'POST',
    responseStatus: 200,
    responseBody: { ok: true },
  },
  {
    id: 'RPT-102',
    name: 'Health Check Test',
    type: 'Status Code Testing',
    targetUrl: 'https://example.com',
    executedAt: '28 Nov 2026',
    status: 'Failed',
    method: 'GET',
    responseStatus: 503,
    responseBody: { error: 'Unavailable' },
  },
];

describe('Reports Page', () => {
  beforeEach(() => {
    global.fetch = jest.fn();
  });

  afterEach(() => {
    jest.restoreAllMocks();
  });

  test('renders fetched reports in table and supports filtering by test type', async () => {
    const user = userEvent.setup();
    global.fetch.mockResolvedValueOnce({
      ok: true,
      json: async () => [...mockReports],
    });

    render(<Reports />);

    expect(screen.getByRole('heading', { name: 'Reports' })).toBeInTheDocument();

    // Both reports render initially
    expect(await screen.findByText('Auth Endpoint Test')).toBeInTheDocument();
    expect(screen.getByText('Health Check Test')).toBeInTheDocument();

    // Filter by "Functional Testing"
    const filterSelect = screen.getByLabelText(/Filter by Type:/i);
    await user.selectOptions(filterSelect, 'Functional Testing');

    expect(screen.getByText('Auth Endpoint Test')).toBeInTheDocument();
    expect(screen.queryByText('Health Check Test')).not.toBeInTheDocument();

    // Filter by "Response Testing" (no matching items)
    await user.selectOptions(filterSelect, 'Response Testing');
    expect(screen.getByText('No reports found for the selected test type.')).toBeInTheDocument();
  });

  test('displays error banner and offline fallback reports when fetch fails', async () => {
    jest.spyOn(console, 'error').mockImplementation(() => {});
    global.fetch.mockRejectedValueOnce(new Error('Connection refused'));

    render(<Reports />);

    expect(
      await screen.findByText(/Could not connect to backend server\. Showing offline demo data\./i)
    ).toBeInTheDocument();

    expect(screen.getByText('Login Functionality Test')).toBeInTheDocument();
    expect(screen.getByText('API Performance Test')).toBeInTheDocument();
    expect(screen.getByText('User Registration Test')).toBeInTheDocument();
  });

  test('paginates reports when more than 10 items are returned', async () => {
    const user = userEvent.setup();
    const twelveReports = Array.from({ length: 12 }, (_, idx) => ({
      id: `RPT-${idx + 1}`,
      name: `Test Suite ${idx + 1}`,
      type: 'Functional Testing',
      targetUrl: `https://example.com{idx + 1}`,
      executedAt: '28 Nov 2026',
      status: 'Passed',
    }));

    global.fetch.mockResolvedValueOnce({
      ok: true,
      json: async () => twelveReports,
    });

    render(<Reports />);

    // Reports.jsx reverses the array, so Test Suite 12..3 are on page 1, and Test Suite 2..1 are on page 2
    expect(await screen.findByText('Test Suite 12')).toBeInTheDocument();
    expect(screen.queryByText('Test Suite 1')).not.toBeInTheDocument();

    const nextButton = screen.getByRole('button', { name: /Next/i });
    await user.click(nextButton);

    expect(await screen.findByText('Test Suite 1')).toBeInTheDocument();
    expect(screen.queryByText('Test Suite 12')).not.toBeInTheDocument();

    const prevButton = screen.getByRole('button', { name: /Previous|Prev/i });
    await user.click(prevButton);

    expect(await screen.findByText('Test Suite 12')).toBeInTheDocument();
  });

  test('opens and closes the report detail modal when View is clicked', async () => {
    const user = userEvent.setup();
    global.fetch.mockResolvedValueOnce({
      ok: true,
      json: async () => [...mockReports],
    });

    render(<Reports />);

    const targetRow = (await screen.findByText('Auth Endpoint Test')).closest('tr');
    const viewButton = within(targetRow).getByRole('button', { name: /View/i });
    await user.click(viewButton);

    // Modal should display report details including HTTP method and formatted JSON body
    expect(screen.getByText(/POST/i)).toBeInTheDocument();
    expect(screen.getByText(/"ok": true/i)).toBeInTheDocument();

    const closeButtons = screen.getAllByRole('button', { name: /Close|×/i });
    await user.click(closeButtons[0]);

    expect(screen.queryByText(/"ok": true/i)).not.toBeInTheDocument();
  });
});
