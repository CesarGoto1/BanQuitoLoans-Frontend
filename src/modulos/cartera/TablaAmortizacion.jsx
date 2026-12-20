import { Estado, Tabla, formatoDinero, formatoFecha } from '../../compartido/api.jsx';

export default function TablaAmortizacion({ cuotas }) {
  return (
    <Tabla
      etiqueta="Tabla de amortización"
      vacio="La operación no tiene cuotas."
      columnas={['N.º', 'Vence', 'Capital', 'Interés', 'Seguro', 'Cuota', 'Mora', 'Pagado', 'Pendiente', 'Estado', 'Saldo']}
      filas={cuotas.map((c) => [
        c.numeroCuota,
        formatoFecha(c.fechaVencimiento),
        formatoDinero(c.valorCapital),
        formatoDinero(c.valorInteres),
        formatoDinero(c.valorSeguro),
        <strong key="v">{formatoDinero(c.valorCuota)}</strong>,
        formatoDinero(c.moraAcumulada),
        formatoDinero(c.valorPagado),
        formatoDinero(c.valorPendiente),
        <Estado key="e" valor={c.estadoCuota} />,
        formatoDinero(c.saldoCapitalPosterior),
      ])}
    />
  );
}
