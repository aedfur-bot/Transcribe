import { describe, expect, it } from 'vitest';
import { render, screen, fireEvent, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { AnatomyExplorer } from './AnatomyExplorer';

function setup(brakeType: 'air' | 'hydraulic' = 'air') {
  const r = render(
    <AnatomyExplorer
      inspectionId="insp-1"
      vehicleType="combination"
      brakeType={brakeType}
      results={{ 'sa-tread-01': { status: 'defect', notes: 'Low', naReason: '', updatedAt: '' } }}
    />,
  );
  return { ...r, user: userEvent.setup() };
}

describe('AnatomyExplorer', () => {
  it('renders hotspots with checklist data attributes and no selection', () => {
    const { container } = setup();
    const hs = container.querySelectorAll('[data-hotspot-id]');
    expect(hs.length).toBeGreaterThan(10);
    for (const h of hs) expect(h.getAttribute('data-section-id')).toBeTruthy();
    expect(container.querySelector('[data-hotspot-id="ds-fuel"]')).toHaveAttribute('data-item-id', 'dd-fuel-01');
    expect(container.querySelector('.hotspot.is-selected')).toBeNull();
  });

  it('tapping a hotspot shows its section and item list', async () => {
    const { container } = setup();
    fireEvent.click(container.querySelector('[data-hotspot-id="ds-steer-wheel"]')!);
    const panel = screen.getByRole('region', { name: 'Steering axle tire and wheel' });
    expect(within(panel).getByText(/Steering axle \(suspension, brakes, tires\)/)).toBeInTheDocument();
    expect(within(panel).getAllByRole('link')).toHaveLength(7);
    expect(within(panel).getByText('Defect')).toBeInTheDocument();
    expect(container.querySelector('[data-hotspot-id="ds-steer-wheel"]')).toHaveClass('is-selected');
  });

  it('tapping an item navigates to the checklist at that item', async () => {
    const { container, user } = setup();
    fireEvent.click(container.querySelector('[data-hotspot-id="ds-landing"]')!);
    const link = screen.getByRole('link', { name: /Landing gear/ });
    expect(link).toHaveAttribute('href', '#/inspection/insp-1?item=tc-landing-01');
    await user.click(link);
    expect(window.location.hash).toBe('#/inspection/insp-1?item=tc-landing-01');
  });

  it('hides items that do not apply to the brake type', () => {
    const { container } = setup('hydraulic');
    fireEvent.click(container.querySelector('[data-hotspot-id="ds-drive-susp"]')!);
    const panel = screen.getByRole('region', { name: /Drive axles: suspension and brakes/ });
    expect(within(panel).queryByText('Slack adjusters and pushrods')).toBeNull();
    expect(within(panel).getByText('Brake drums and linings')).toBeInTheDocument();
  });

  it('works from the keyboard', async () => {
    const { container, user } = setup();
    (container.querySelector('[data-hotspot-id="ds-door"]') as SVGElement).focus();
    await user.keyboard('{Enter}');
    expect(screen.getByRole('region', { name: /Driver door/ })).toBeInTheDocument();
  });
});
