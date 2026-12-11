import { BadRequestException } from '@nestjs/common';
import { ParseUuidPathPipe } from './parse-uuid-path.pipe';

describe('ParseUuidPathPipe', () => {
  const pipe = new ParseUuidPathPipe('fileId', 'El identificador del archivo no es válido.');

  it.each(['6b1f2c3d-0a41-4d7e-9a52-1c3e5f7a9b01', '6B1F2C3D-0A41-4D7E-9A52-1C3E5F7A9B01'])('acepta "%s"', (value) => {
    expect(pipe.transform(value)).toBe(value);
  });

  it.each(['abc', '7', '', '6b1f2c3d0a414d7e9a521c3e5f7a9b01', '6b1f2c3d-0a41-4d7e-9a52-1c3e5f7a9b0g'])(
    'rechaza "%s" con INVALID_PATH_PARAMETER',
    (value) => {
      let error: BadRequestException | undefined;
      try {
        pipe.transform(value);
      } catch (e) {
        error = e as BadRequestException;
      }

      expect(error).toBeInstanceOf(BadRequestException);
      expect(error!.getResponse()).toEqual({
        statusCode: 400,
        error: 'Bad Request',
        code: 'INVALID_PATH_PARAMETER',
        message: 'El identificador del archivo no es válido.',
        details: [{ field: 'fileId', message: 'Debe ser un identificador válido.' }],
      });
    },
  );
});
