import { render, screen, waitFor, act } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import BackgroundTasks from './pages/BackgroundTasks';

const mockTasks = [
  {
    reportId: 'REP-101',
    testName: 'Auth API Suite',
    startedAt: '10:30 AM',
    status: 'Running',
    progress: 65,
    cached: false,
  },
  {
    reportId: 'REP-102',
    testName: 'Payment Smoke Test',
    startedAt: '10:28 AM',
    status: 'Completed',
    progress: 100,
    cached: true,
  },
];

describe('BackgroundTasks Page', () => {
  beforeEach(() => {
    jest.useFakeTimers();
    global.fetch = jest.fn();
  });

  afterEach(() => {
    jest.runOnlyPendingTimers();
    jest.useRealTimers();
    jest.restoreAllMocks();
  });

  test('displays empty state message when no tasks are returned', async () => {
    global.fetch.mockResolvedValueOnce({
      ok: true,
      json: async () => [],
    });

    render(<BackgroundTasks />);

    expect(screen.getByRole('heading', { name: 'Background Tasks' })).toBeInTheDocument();
    expect(
      await screen.findByText(/No background tasks yet\. Run a test from Test Runner to see live execution\./i)
    ).toBeInTheDocument();
  });

  test('renders fetched tasks with status badges, cached tags, and progress percentages', async () => {
    global.fetch.mockResolvedValueOnce({
      ok: true,
      json: async () => mockTasks,
    });

    render(<BackgroundTasks />);

    expect(await screen.findByText('Auth API Suite')).toBeInTheDocument();
    expect(screen.getByText('REP-101 • Started at 10:30 AM')).toBeInTheDocument();
    expect(screen.getByText('Running')).toBeInTheDocument();
    expect(screen.getByText('65%')).toBeInTheDocument();

    expect(screen.getByText('Payment Smoke Test')).toBeInTheDocument();
    expect(screen.getByText('Cached ⚡')).toBeInTheDocument();
    expect(screen.getByText('Completed')).toBeInTheDocument();
    expect(screen.getByText('100%')).toBeInTheDocument();
  });

  test('polls backend every 1.5 seconds for task updates', async () => {
    global.fetch.mockResolvedValue({
      ok: true,
      json: async () => [],
    });

    render(<BackgroundTasks />);

    await waitFor(() => expect(global.fetch).toHaveBeenCalledTimes(1));

    act(() => {
      jest.advanceTimersByTime(1500);
    });

    await waitFor(() => expect(global.fetch).toHaveBeenCalledTimes(2));
    expect(global.fetch).toHaveBeenLastCalledWith('http://localhost:8080/api/tests/tasks');
  });

  test('clicking Refresh clears cache, shows temporary notice, and reloads tasks', async () => {
    const user = userEvent.setup({ advanceTimers: jest.advanceTimersByTime });

    global.fetch
      .mockResolvedValueOnce({
        ok: true,
        json: async () => mockTasks,
      })
      .mockResolvedValueOnce({
        ok: true,
        text: async () => 'Cleared 2 cached items',
      })
      .mockResolvedValueOnce({
        ok: true,
        json: async () => [],
      });

    render(<BackgroundTasks />);

    expect(await screen.findByText('Auth API Suite')).toBeInTheDocument();

    const refreshBtn = screen.getByRole('button', { name: /Refresh/i });
    await user.click(refreshBtn);

    expect(global.fetch).toHaveBeenCalledWith('http://localhost:8080/api/tests/cache/clear', {
      method: 'POST',
    });

    expect(await screen.findByText('Cleared 2 cached items')).toBeInTheDocument();
    expect(await screen.findByText(/No background tasks yet/i)).toBeInTheDocument();

    act(() => {
      jest.advanceTimersByTime(3500);
    });

    await waitFor(() => {
      expect(screen.queryByText('Cleared 2 cached items')).not.toBeInTheDocument();
    });
  });
});
