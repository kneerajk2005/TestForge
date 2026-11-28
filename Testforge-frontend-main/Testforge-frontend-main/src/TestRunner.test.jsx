import { render, screen, fireEvent } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import TestRunner from './pages/TestRunner';

describe('TestRunner Page', () => {
  beforeEach(() => {
    global.fetch = jest.fn();
  });

  afterEach(() => {
    jest.restoreAllMocks();
  });

  test('renders form fields and locked default headers', () => {
    render(<TestRunner />);

    expect(screen.getByRole('heading', { name: 'Test Runner' })).toBeInTheDocument();
    expect(screen.getByLabelText(/Test Name \*/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/Target URL \*/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/Request Method \*/i)).toHaveValue('GET');
    expect(screen.getByText('{ "Content-Type": "application/json" }')).toBeInTheDocument();
    expect(screen.getByLabelText(/Timeout \(Milliseconds\) \*/i)).toHaveValue(5000);
  });

  test('validates required fields, URL protocol, JSON inputs, and timeout bounds', async () => {
    const user = userEvent.setup();
    render(<TestRunner />);

    // Submit empty form
    const submitBtn = screen.getByRole('button', { name: /Run Test/i });
    await user.click(submitBtn);

    expect(screen.getByText('Test name is required.')).toBeInTheDocument();
    expect(screen.getByText('Target URL is required.')).toBeInTheDocument();
    expect(screen.getByText('Please enter valid data.')).toBeInTheDocument();

    // Test invalid protocol, malformed JSON, and out-of-range timeout
    await user.type(screen.getByLabelText(/Test Name \*/i), 'Invalid Config Test');
    fireEvent.change(screen.getByLabelText(/Target URL \*/i), {
      target: { value: 'ftp://://example.com' },
    });

    fireEvent.change(screen.getByLabelText(/Query Parameters \(JSON\)/i), {
      target: { value: 'not-valid-json' },
    });
    fireEvent.change(screen.getByLabelText(/Request Body \(JSON\)/i), {
      target: { value: '[]' },
    });

    const timeoutInput = screen.getByLabelText(/Timeout \(Milliseconds\) \*/i);
    await user.clear(timeoutInput);
    await user.type(timeoutInput, '500');

    await user.click(submitBtn);

    expect(
      screen.getByText(/Only HTTP and HTTPS URLs are allowed\.|Please enter a valid URL\./i)
    ).toBeInTheDocument();
    expect(screen.getByText('Query parameters must contain valid JSON.')).toBeInTheDocument();
    expect(screen.getByText('Request body must be a JSON object.')).toBeInTheDocument();
    expect(
      screen.getByText('Timeout must be between 1000 and 60000 milliseconds.')
    ).toBeInTheDocument();
    expect(global.fetch).not.toHaveBeenCalled();
  });

  test('submits valid test configuration with appended query params and displays report ID', async () => {
    const user = userEvent.setup();
    global.fetch.mockResolvedValueOnce({
      ok: true,
      json: async () => ({ reportId: 'RPT-999' }),
    });

    render(<TestRunner />);

    await user.type(screen.getByLabelText(/Test Name \*/i), 'Update Student API');
    await user.selectOptions(screen.getByLabelText(/Test Type \*/i), 'Status Code Testing');
    await user.type(screen.getByLabelText(/Description/i), 'Verifies PUT student update');
    fireEvent.change(screen.getByLabelText(/Target URL \*/i), {
      target: { value: 'http://localhost:9000/api/student/update' },
    });
    await user.selectOptions(screen.getByLabelText(/Request Method \*/i), 'PUT');

    fireEvent.change(screen.getByLabelText(/Query Parameters \(JSON\)/i), {
      target: { value: '{"id": "4"}' },
    });
    fireEvent.change(screen.getByLabelText(/Request Body \(JSON\)/i), {
      target: { value: '{"name": "Neeraj"}' },
    });

    await user.click(screen.getByRole('button', { name: /Run Test/i }));

    expect(global.fetch).toHaveBeenCalledWith(
      'http://localhost:8080/api/tests/run-async',
      expect.objectContaining({
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
      })
    );

    const requestBodySent = JSON.parse(global.fetch.mock.calls[0][1].body);
    expect(requestBodySent).toEqual({
      testName: 'Update Student API',
      testType: 'Status Code Testing',
      description: 'Verifies PUT student update',
      targetUrl: 'http://localhost:9000/api/student/update?id=4',
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      queryParameters: { id: '4' },
      requestBody: { name: 'Neeraj' },
      timeout: 5000,
    });

    expect(
      await screen.findByText(/Test queued successfully! Report ID: RPT-999/i)
    ).toBeInTheDocument();
  });

  test('displays connection error message when backend fetch rejects', async () => {
    const user = userEvent.setup();
    jest.spyOn(console, 'error').mockImplementation(() => {});
    global.fetch.mockRejectedValueOnce(new Error('Failed to fetch'));

    render(<TestRunner />);

    await user.type(screen.getByLabelText(/Test Name \*/i), 'Health Check');
    fireEvent.change(screen.getByLabelText(/Target URL \*/i), {
      target: { value: 'http://localhost:9000/health' },
    });

    await user.click(screen.getByRole('button', { name: /Run Test/i }));

    expect(
      await screen.findByText(/Execution Failed: Could not connect to backend server \(Failed to fetch\)\./i)
    ).toBeInTheDocument();
  });
});
