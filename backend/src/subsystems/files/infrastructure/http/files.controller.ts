import { Controller, Get, Param } from '@nestjs/common';
import type { AuthenticatedUser } from '../../../../shared/domain/authenticated-user';
import { AnyAuthenticatedUser, CurrentUser } from '../../../../shared/http/auth/auth.decorators';
import { ParseUuidPathPipe } from '../../../../shared/http/parse-uuid-path.pipe';
import { DownloadFile } from '../../core/application/use-cases/download-file.use-case';
import { GetFile } from '../../core/application/use-cases/get-file.use-case';
import { GetFilePreview } from '../../core/application/use-cases/get-file-preview.use-case';
import { GetFilePrintable } from '../../core/application/use-cases/get-file-printable.use-case';
import { FileViewer } from '../../core/domain/value-objects/file-viewer.vo';
import {
  FileDownloadResponse,
  FileDownloadResponseBody,
  FilePreviewResponse,
  FilePreviewResponseBody,
  FilePrintableResponse,
  FilePrintableResponseBody,
  FileResponse,
  FileResponseBody,
} from './files.response';

const FILE_ID = new ParseUuidPathPipe('fileId', 'El identificador del archivo no es válido.');

/**
 * Lectura de archivos (contrato §3.15). Abierto a cualquier usuario con sesión: quién ve cada archivo lo decide
 * `FileViewer`, y quien no lo ve recibe el mismo 404 que un archivo inexistente, nunca un 403 (D-110).
 */
@Controller('files')
@AnyAuthenticatedUser()
export class FilesController {
  constructor(
    private readonly getFile: GetFile,
    private readonly getFilePreview: GetFilePreview,
    private readonly getFilePrintable: GetFilePrintable,
    private readonly downloadFile: DownloadFile,
  ) {}

  @Get(':fileId')
  async get(
    @Param('fileId', FILE_ID) fileId: string,
    @CurrentUser() user: AuthenticatedUser,
  ): Promise<FileResponseBody> {
    return FileResponse.from(
      await this.getFile.execute({ fileId, viewer: FileViewer.fromPermissions(user.permissions) }),
    );
  }

  @Get(':fileId/preview')
  async preview(
    @Param('fileId', FILE_ID) fileId: string,
    @CurrentUser() user: AuthenticatedUser,
  ): Promise<FilePreviewResponseBody> {
    const viewer = FileViewer.fromPermissions(user.permissions);
    return FilePreviewResponse.from(await this.getFilePreview.execute({ fileId, viewer }));
  }

  @Get(':fileId/printable')
  async printable(
    @Param('fileId', FILE_ID) fileId: string,
    @CurrentUser() user: AuthenticatedUser,
  ): Promise<FilePrintableResponseBody> {
    const viewer = FileViewer.fromPermissions(user.permissions);
    return FilePrintableResponse.from(await this.getFilePrintable.execute({ fileId, viewer }));
  }

  @Get(':fileId/download')
  async download(
    @Param('fileId', FILE_ID) fileId: string,
    @CurrentUser() user: AuthenticatedUser,
  ): Promise<FileDownloadResponseBody> {
    const viewer = FileViewer.fromPermissions(user.permissions);
    return FileDownloadResponse.from(await this.downloadFile.execute({ fileId, viewer, userId: user.userId }));
  }
}
