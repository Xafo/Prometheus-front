import { describe, expect, it } from 'vitest'
import { ErrorApi } from './cliente'
import { leerError, textoError } from './errores'

describe('leerError (D-20)', () => {
  it('sin red: «Error de conexión» con código 500 y se puede reintentar', () => {
    const e = leerError(new TypeError('Failed to fetch'))
    expect(e.codigo).toBe('SIN_CONEXION')
    expect(e.mensaje).toBe('Error de conexión, valide su internet e intente de nuevo.')
    expect(e.sugerencia).toBe('Código de error: 500.')
    expect(e.reintentable).toBe(true)
  })
  it('error de Oracle con texto: se muestra el texto y el código ORA', () => {
    const e = leerError(new ErrorApi(422, { title: 'no es un mes válido', codigo: 'ERROR_ORACLE', oracle: 'ORA-01843', referencia: 'BB1218' }))
    expect(e.mensaje).toBe('no es un mes válido')
    expect(e.sugerencia).toMatch(/ORA-01843/)
  })
  it('una validación muestra su texto', () => {
    expect(leerError(new ErrorApi(400, { errors: { fecha: ['La fecha de nacimiento no puede ser futura.'] } })).mensaje).toBe('La fecha de nacimiento no puede ser futura.')
  })
  it('lleva la referencia y el código que manda el servidor', () => {
    const e = leerError(new ErrorApi(422, { title: 'No se pudo calcular la prima por un problema de configuración del producto.', codigo: 'TARIFA_CONFIG', referencia: 'A1B2C3' }))
    expect(e.mensaje).toMatch(/configuración/)
    expect(e.referencia).toBe('A1B2C3')
    expect(e.codigo).toBe('TARIFA_CONFIG')
    expect(e.reintentable).toBe(false)
  })
  it('servidor u Oracle sin responder: «Error de conexión» con su código y se puede reintentar', () => {
    const e = leerError(new ErrorApi(503, { title: 'Error de conexión, valide su internet e intente de nuevo.', codigo: 'ERROR_CONEXION', referencia: 'ZZZ999' }))
    expect(e.reintentable).toBe(true)
    expect(e.mensaje).toMatch(/Error de conexión/)
    expect(e.sugerencia).toBe('Código de error: 503.')
  })
  it('lista las validaciones y nunca muestra un backtrace crudo', () => {
    expect(leerError(new ErrorApi(400, { errors: { a: ['Falta el nombre.'], b: ['Falta la fecha.'] } })).mensaje).toBe('Hay 2 datos por corregir: Falta el nombre. · Falta la fecha.')
    expect(leerError(new ErrorApi(500, { title: 'ORA-06512: en "FICOHSA.PR"' }), 'Falla').mensaje).toMatch(/Error de conexión/)
    expect(leerError(new ErrorApi(401, null)).codigo).toBe('SESION_VENCIDA')
  })
  it('textoError une mensaje y sugerencia', () => {
    expect(textoError('Hola')).toBe('Hola')
    expect(textoError(leerError(new ErrorApi(429, null)))).toBe('Demasiadas solicitudes seguidas. Espera un minuto e intenta de nuevo.')
  })
})
