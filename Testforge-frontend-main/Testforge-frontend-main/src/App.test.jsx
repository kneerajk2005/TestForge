import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import App from './App';

jest.mock('./pages/Dashboard', () => () => <div>Mock Dashboard Page</div>);
jest.mock('./pages/TestRunner', () => () => <div>Mock TestRunner Page</div>);
jest.mock('./pages/Reports', () => () => <div>Mock Reports Page</div>);
jest.mock('./pages/BackgroundTasks', () => () => <div>Mock BackgroundTasks Page</div>);
jest.mock('./pages/ScheduledTasks', () => () => <div>Mock ScheduledTasks Page</div>);
jest.mock('./pages/Settings', () => () => <div>Mock Settings Page</div>);

describe('App Layout and Navigation', () => {
  test('renders branding, sidebar navigation, header, and footer', () => {
    render(
      <MemoryRouter initialEntries={['/']}>
        <App />
      </MemoryRouter>
    );

    expect(screen.getByRole('heading', { name: /TestForge/i })).toBeInTheDocument();
    expect(screen.getByText('Workspace / TestFlow')).toBeInTheDocument();
    expect(screen.getByText(/System Online/i)).toBeInTheDocument();
    expect(screen.getByText('Team 7')).toBeInTheDocument();
    expect(screen.getByText('Administrator')).toBeInTheDocument();
    expect(screen.getByText(/TestForge · Team 7 · React JS \+ Spring Boot/i)).toBeInTheDocument();
    expect(screen.getByText('Mock Dashboard Page')).toBeInTheDocument();
  });

  test('navigates between pages when sidebar links are clicked', async () => {
    const user = userEvent.setup();
    render(
      <MemoryRouter initialEntries={['/']}>
        <App />
      </MemoryRouter>
    );

    await user.click(screen.getByRole('link', { name: /Background Tasks/i }));
    expect(screen.getByText('Mock BackgroundTasks Page')).toBeInTheDocument();

    await user.click(screen.getByRole('link', { name: /Test Runner/i }));
    expect(screen.getByText('Mock TestRunner Page')).toBeInTheDocument();

    await user.click(screen.getByRole('link', { name: /Reports/i }));
    expect(screen.getByText('Mock Reports Page')).toBeInTheDocument();

    await user.click(screen.getByRole('link', { name: /Schedule Tasks/i }));
    expect(screen.getByText('Mock ScheduledTasks Page')).toBeInTheDocument();

    await user.click(screen.getByRole('link', { name: /Settings/i }));
    expect(screen.getByText('Mock Settings Page')).toBeInTheDocument();
  });
});
