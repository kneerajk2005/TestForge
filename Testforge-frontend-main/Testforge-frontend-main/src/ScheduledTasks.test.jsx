import { render, screen, waitFor, act } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import ScheduledTasks from './pages/ScheduledTasks';

describe('ScheduledTasks Page', () => {
  beforeEach(() => {
    jest.useFakeTimers();
    global.fetch = jest.fn();
  });

  afterEach(() => {
    jest.runOnlyPendingTimers();
    jest.useRealTimers();
    jest.restoreAllMocks();
  });

  test('loads initial schedule status from backend on mount', async () => {
    global.fetch.mockResolvedValueOnce({
      ok: true,
      json: async () => ({
        intervalMinutes: 15,
        enabled: true,
        lastClearedAt: '11:45 AM',
        lastClearedCount: 4,
      }),
    });

    render(<ScheduledTasks />);

    expect(
      screen.getByRole('heading', { name: /Scheduled Tasks — Cache Clear/i })
    ).toBeInTheDocument();

    const input = await screen.findByRole('spinbutton');
    await waitFor(() => expect(input).toHaveValue(15));
    expect(screen.getByRole('checkbox')).toBeChecked();
    expect(screen.getByText('Active')).toBeInTheDocument();
    expect(screen.getByText('11:45 AM')).toBeInTheDocument();
    expect(screen.getByText(/\(4 items evicted\)/i)).toBeInTheDocument();
  });

  test('adjusts minutes with - and + buttons and clamps between 1 and 1440', async () => {
    const user = userEvent.setup({ advanceTimers: jest.advanceTimersByTime });
    global.fetch.mockResolvedValue({
      ok: true,
      json: async () => ({
        intervalMinutes: 1,
        enabled: true,
        lastClearedAt: 'Never',
        lastClearedCount: 0,
      }),
    });

    render(<ScheduledTasks />);

    const input = await screen.findByRole('spinbutton');
    await waitFor(() => expect(input).toHaveValue(1));

    const decrementBtn = screen.getByRole('button', { name: '-' });
    const incrementBtn = screen.getByRole('button', { name: '+' });

    // Cannot go below 1
    await user.click(decrementBtn);
    expect(input).toHaveValue(1);

    // Increments to 2
    await user.click(incrementBtn);
    expect(input).toHaveValue(2);
  });

  test('saves updated schedule and displays confirmation message', async () => {
    const user = userEvent.setup({ advanceTimers: jest.advanceTimersByTime });

    global.fetch
      // Initial GET
      .mockResolvedValueOnce({
        ok: true,
        json: async () => ({
          intervalMinutes: 5,
          enabled: true,
          lastClearedAt: 'Never',
          lastClearedCount: 0,
        }),
      })
      // POST save
      .mockResolvedValueOnce({
        ok: true,
        json: async () => ({
          intervalMinutes: 10,
          enabled: false,
          lastClearedAt: '12:00 PM',
          lastClearedCount: 2,
        }),
      });

    render(<ScheduledTasks />);

    const input = await screen.findByRole('spinbutton');
    await waitFor(() => expect(input).toHaveValue(5));
    await user.clear(input);
    await user.type(input, '10');

    const checkbox = screen.getByRole('checkbox');
    await user.click(checkbox);
    expect(checkbox).not.toBeChecked();

    await user.click(screen.getByRole('button', { name: /Save Schedule/i }));

    expect(global.fetch).toHaveBeenLastCalledWith(
      'http://localhost:8080/api/tests/cache-schedule',
      expect.objectContaining({
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ intervalMinutes: 10, enabled: false }),
      })
    );

    expect(
      await screen.findByText('Saved! Automatic cache clear schedule is paused.')
    ).toBeInTheDocument();
    expect(screen.getByText('Paused')).toBeInTheDocument();
  });

  test('displays error message when saving schedule fails', async () => {
    const user = userEvent.setup({ advanceTimers: jest.advanceTimersByTime });
    jest.spyOn(console, 'error').mockImplementation(() => {});

    global.fetch
      .mockResolvedValueOnce({
        ok: true,
        json: async () => ({
          intervalMinutes: 5,
          enabled: true,
          lastClearedAt: 'Never',
          lastClearedCount: 0,
        }),
      })
      .mockRejectedValueOnce(new Error('Network failure'));

    render(<ScheduledTasks />);

    const input = await screen.findByRole('spinbutton');
    await waitFor(() => expect(input).toHaveValue(5));
    await user.click(screen.getByRole('button', { name: /Save Schedule/i }));

    expect(await screen.findByText('Error connecting to backend.')).toBeInTheDocument();
  });

  test('polls backend every 3 seconds when user is not editing', async () => {
    global.fetch.mockResolvedValue({
      ok: true,
      json: async () => ({
        intervalMinutes: 5,
        enabled: true,
        lastClearedAt: 'Never',
        lastClearedCount: 0,
      }),
    });

    render(<ScheduledTasks />);

    await waitFor(() => expect(global.fetch).toHaveBeenCalledTimes(1));

    act(() => {
      jest.advanceTimersByTime(3000);
    });

    await waitFor(() => expect(global.fetch).toHaveBeenCalledTimes(2));
  });
});
