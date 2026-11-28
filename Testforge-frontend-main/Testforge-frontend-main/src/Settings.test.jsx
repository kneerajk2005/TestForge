import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import Settings from './pages/Settings';

const mockReports = [
  {
    id: 101,
    name: 'Login Test',
    testName: 'Login Test',
    type: 'Functional Testing',
    testType: 'Functional Testing',
    status: 'Passed',
    executedAt: '10:00 AM',
  },
  {
    id: 102,
    name: 'Payment API',
    testName: 'Payment API',
    type: 'Integration Testing',
    testType: 'Integration Testing',
    status: 'Failed',
    executedAt: '10:15 AM',
  },
];

describe('Settings Page', () => {
  beforeEach(() => {
    global.fetch = jest.fn();
  });

  afterEach(() => {
    jest.restoreAllMocks();
  });

  test('renders workspace settings, loads sorted reports, and updates workspace name', async () => {
    const user = userEvent.setup();
    global.fetch.mockResolvedValueOnce({
      ok: true,
      json: async () => mockReports,
    });

    render(<Settings />);

    expect(screen.getByRole('heading', { name: 'Settings' })).toBeInTheDocument();

    const workspaceInput = screen.getByDisplayValue('Team 7');
    await user.clear(workspaceInput);
    await user.type(workspaceInput, 'QA Engineering');
    expect(workspaceInput).toHaveValue('QA Engineering');

    expect(await screen.findByText('Payment API')).toBeInTheDocument();
    expect(screen.getByText('Login Test')).toBeInTheDocument();
  });

  test('allows selecting individual reports and sending them via email', async () => {
    const user = userEvent.setup();
    global.fetch
      .mockResolvedValueOnce({
        ok: true,
        json: async () => mockReports,
      })
      .mockResolvedValueOnce({
        ok: true,
        text: async () => 'Sent 1 report(s) successfully.',
      });

    render(<Settings />);

    const paymentRow = (await screen.findByText('Payment API')).closest('tr');
    const rowCheckbox = within(paymentRow).getByRole('checkbox');

    const sendButton = screen.getByRole('button', { name: /Send Selected \(0\)/i });
    expect(sendButton).toBeDisabled();

    await user.click(rowCheckbox);
    expect(screen.getByRole('button', { name: /Send Selected \(1\)/i })).toBeEnabled();

    const emailInput = screen.getByPlaceholderText(/Recipient email/i);
    await user.type(emailInput, 'teammate@example.com');

    await user.click(screen.getByRole('button', { name: /Send Selected \(1\)/i }));

    expect(global.fetch).toHaveBeenLastCalledWith(
      'http://localhost:8080/api/tests/reports/email',
      expect.objectContaining({
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          recipientEmail: 'teammate@example.com',
          ids:[102],
        }),
      })
    );

    expect(await screen.findByText('Sent 1 report(s) successfully.')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Send Selected \(0\)/i })).toBeDisabled();
  });

  test('select-all header checkbox toggles all reports on the current page', async () => {
    const user = userEvent.setup();
    global.fetch.mockResolvedValueOnce({
      ok: true,
      json: async () => mockReports,
    });

    render(<Settings />);

    await screen.findByText('Payment API');

    const checkboxes = screen.getAllByRole('checkbox');
    const selectAllCheckbox = checkboxes[0];

    await user.click(selectAllCheckbox);
    expect(screen.getByText(/\(2 selected\)/i)).toBeInTheDocument();

    await user.click(selectAllCheckbox);
    expect(screen.getByText(/\(0 selected\)/i)).toBeInTheDocument();
  });

  test('displays error banner when loading reports fails', async () => {
    jest.spyOn(console, 'error').mockImplementation(() => {});
    global.fetch.mockRejectedValueOnce(new Error('Network Error'));

    render(<Settings />);

    expect(await screen.findByText('Could not load reports from backend.')).toBeInTheDocument();
  });
});
