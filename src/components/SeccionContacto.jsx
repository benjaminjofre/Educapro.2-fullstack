import { Container, Row, Col, Button } from 'react-bootstrap';

export const CONTACTO = {
  admision: { telefono: '+56229413370', whatsapp: '+56973142265' },
  mesa: { whatsapp: '+56228754410' },
  telefonos: ['+56227689120', '6004102026'],
  correo: 'contacto@educapro.cl',
};

export const SERVICIOS = [
  'Servicios Académicos',
  'Servicios de Financiamiento',
  'Servicios de Vida Estudiantil',
  'Servicios Tecnológicos',
  'Otros Servicios',
];

export function formatearTelefono(numero) {
  const n = numero.replace(/\D/g, '');
  if (n.startsWith('600')) return `${n.slice(0, 3)} ${n.slice(3, 6)} ${n.slice(6)}`;
  if (n.startsWith('569')) return `+56 9 ${n.slice(3, 7)} ${n.slice(7)}`;
  if (n.startsWith('562')) return `(+56) 2 ${n.slice(3, 7)} ${n.slice(7)}`;
  return numero;
}

const enlace = { color: '#ffc107', fontWeight: 600 };
const separador = { borderTop: '1px solid rgba(255,255,255,.35)', margin: '1rem 0' };

function Telefono({ numero }) {
  return (
    <a href={`tel:${numero}`} className="text-white text-decoration-none">
      {formatearTelefono(numero)}
    </a>
  );
}

function WhatsApp({ numero }) {
  return (
    <a href={`https://wa.me/${numero.replace(/\D/g, '')}`} target="_blank" rel="noreferrer" style={enlace}>
      💬 {formatearTelefono(numero)}
    </a>
  );
}

export default function SeccionContacto() {
  return (
    <section id="contacto" className="text-white mt-5" style={{ backgroundColor: '#1e1e1e' }} aria-labelledby="titulo-contacto">
      <Container className="py-5">
        <div className="d-flex flex-wrap align-items-center justify-content-between gap-3 mb-4">
          <h2 id="titulo-contacto" className="h3 fw-bold mb-0">¿Tienes dudas? Conversemos</h2>
          <Button
            href={`mailto:${CONTACTO.correo}`}
            variant="outline-light"
            className="rounded-pill px-4 fw-bold text-uppercase"
          >
            Contáctanos
          </Button>
        </div>
        <Row className="g-4">
          <Col md={4}>
            <h3 className="h5 fw-bold">Admisión</h3>
            <div><Telefono numero={CONTACTO.admision.telefono} /></div>
            <div>WhatsApp: <WhatsApp numero={CONTACTO.admision.whatsapp} /></div>
            <div className="small text-white-50 mt-2">Lunes a viernes, 9:00 a 18:00 h</div>
          </Col>
          <Col md={4}>
            <h3 className="h5 fw-bold text-uppercase">Mesa de servicios</h3>
            <div>WhatsApp: <WhatsApp numero={CONTACTO.mesa.whatsapp} /></div>
            <ul className="list-unstyled mb-0 mt-2">
              {SERVICIOS.map((s) => <li key={s}>{s}</li>)}
            </ul>
          </Col>
          <Col md={4}>
            <h3 className="h5 fw-bold">Teléfonos</h3>
            {CONTACTO.telefonos.map((t) => <div key={t}><Telefono numero={t} /></div>)}
            <div className="small text-white-50 mt-2">Te podríamos llamar desde estos números.</div>
            <div className="mt-2">
              <a href={`mailto:${CONTACTO.correo}`} style={enlace}>{CONTACTO.correo}</a>
            </div>
          </Col>
        </Row>
        <div style={separador} />
        <p className="small text-white-50 mb-0">EducaPro · Instituto de formación técnica · Admisión 2026</p>
      </Container>
    </section>
  );
}
