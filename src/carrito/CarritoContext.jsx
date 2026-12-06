import { createContext, useContext, useEffect, useState } from 'react';

const CarritoContext = createContext(null);

function cargar() {
  try {
    const items = JSON.parse(localStorage.getItem('carrito'));
    return Array.isArray(items) ? items : [];
  } catch {
    return [];
  }
}

export function CarritoProvider({ children }) {
  const [items, setItems] = useState(cargar);

  useEffect(() => {
    if (items.length) localStorage.setItem('carrito', JSON.stringify(items));
    else localStorage.removeItem('carrito');
  }, [items]);

  const agregar = (curso) => {
    setItems((actual) => {
      const existe = actual.find((i) => i.codigo === curso.codigo);
      if (existe) {
        return actual.map((i) => (i.codigo === curso.codigo ? { ...i, cantidad: i.cantidad + 1 } : i));
      }
      return [...actual, {
        codigo: curso.codigo,
        nombre: curso.nombre,
        precio: curso.precioVigente ?? curso.precio,
        cantidad: 1,
      }];
    });
  };

  const cambiarCantidad = (codigo, cantidad) => {
    setItems((actual) => (cantidad < 1
      ? actual.filter((i) => i.codigo !== codigo)
      : actual.map((i) => (i.codigo === codigo ? { ...i, cantidad } : i))));
  };

  const quitar = (codigo) => setItems((actual) => actual.filter((i) => i.codigo !== codigo));

  const vaciar = () => setItems([]);

  const total = items.reduce((suma, i) => suma + i.precio * i.cantidad, 0);
  const cantidad = items.reduce((suma, i) => suma + i.cantidad, 0);

  return (
    <CarritoContext.Provider value={{ items, agregar, cambiarCantidad, quitar, vaciar, total, cantidad }}>
      {children}
    </CarritoContext.Provider>
  );
}

export const useCarrito = () => useContext(CarritoContext);
