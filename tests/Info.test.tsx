import { fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';
import { Info } from '@/components/ui/Info';

describe('Info («ⓘ»)', () => {
  it('describe el botón con la nota aunque esté cerrada', () => {
    render(<Info etiqueta="Más información: prueba">Detalle completo de la cifra.</Info>);
    const boton = screen.getByRole('button', { name: 'Más información: prueba' });
    expect(boton).toHaveAccessibleDescription('Detalle completo de la cifra.');
    expect(boton).toHaveAttribute('aria-expanded', 'false');
    expect(screen.queryByRole('tooltip')).toBeNull();
  });

  it('se abre con el teclado y se cierra con Escape', async () => {
    const user = userEvent.setup();
    render(<Info etiqueta="Más información: prueba">Detalle completo.</Info>);
    const boton = screen.getByRole('button', { name: 'Más información: prueba' });
    boton.focus();
    await user.keyboard('{Enter}');
    expect(boton).toHaveAttribute('aria-expanded', 'true');
    expect(screen.getByRole('tooltip')).toHaveTextContent('Detalle completo.');
    fireEvent.keyDown(window, { key: 'Escape' });
    expect(boton).toHaveAttribute('aria-expanded', 'false');
    expect(screen.queryByRole('tooltip')).toBeNull();
  });
});
