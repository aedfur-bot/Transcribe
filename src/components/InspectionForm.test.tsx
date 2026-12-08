import { describe, expect, it, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { InspectionForm } from './InspectionForm';
import type { InspectionFormValues } from '../logic/validation';

const initial: InspectionFormValues = {
  dateTime: '2026-12-08T09:30', location: '', inspector: '', carrier: '', vin: '', unitNumber: '', odometer: '',
  vehicleType: 'combination', brakeType: 'air',
};

function setup(values: Partial<InspectionFormValues> = {}) {
  const onSubmit = vi.fn();
  render(<InspectionForm initial={{ ...initial, ...values }} submitLabel="Start inspection" onSubmit={onSubmit} />);
  return { onSubmit, user: userEvent.setup() };
}

describe('InspectionForm', () => {
  it('blocks submit and shows errors when location and inspector are empty', async () => {
    const { onSubmit, user } = setup();
    await user.click(screen.getByRole('button', { name: 'Start inspection' }));
    expect(onSubmit).not.toHaveBeenCalled();
    expect(screen.getByText('Location is required.')).toBeInTheDocument();
    expect(screen.getByText('Inspector name is required.')).toBeInTheDocument();
    expect(screen.getByLabelText(/Location/)).toHaveAttribute('aria-invalid', 'true');
  });

  it('requires the inspector even when location is given', async () => {
    const { onSubmit, user } = setup();
    await user.type(screen.getByLabelText(/Location/), 'Yard 3');
    await user.click(screen.getByRole('button', { name: 'Start inspection' }));
    expect(onSubmit).not.toHaveBeenCalled();
    expect(screen.queryByText('Location is required.')).not.toBeInTheDocument();
    expect(screen.getByText('Inspector name is required.')).toBeInTheDocument();
  });

  it('pre-fills a remembered inspector name and submits', async () => {
    const { onSubmit, user } = setup({ inspector: 'Pat Driver' });
    expect(screen.getByLabelText(/Inspector name/)).toHaveValue('Pat Driver');
    await user.type(screen.getByLabelText(/Location/), 'Yard 3');
    await user.click(screen.getByLabelText('Straight truck or bus'));
    await user.click(screen.getByLabelText('Hydraulic'));
    await user.click(screen.getByRole('button', { name: 'Start inspection' }));
    expect(onSubmit).toHaveBeenCalledWith(
      expect.objectContaining({ location: 'Yard 3', inspector: 'Pat Driver', vehicleType: 'straight_truck', brakeType: 'hydraulic' }),
    );
  });

  it('defaults to a combination vehicle', () => {
    setup();
    expect(screen.getByLabelText(/^Combination/)).toBeChecked();
  });
});
