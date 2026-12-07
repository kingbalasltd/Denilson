// Define o ícone e as informações de versão do .exe sem precisar de wine (usa resedit, puro JavaScript).
import fs from 'node:fs';
import path from 'node:path';
import * as ResEdit from 'resedit';

export default async function afterPack(ctx) {
  if (ctx.electronPlatformName !== 'win32') return;
  const info = ctx.packager.appInfo;
  const exe = path.join(ctx.appOutDir, `${ctx.packager.platformSpecificBuildOptions.executableName || ctx.packager.appInfo.productFilename}.exe`);
  const ico = path.join(ctx.packager.info.buildResourcesDir, 'icon.ico');
  const exeObj = ResEdit.NtExecutable.from(fs.readFileSync(exe));
  const r = ResEdit.NtExecutableResource.from(exeObj);
  const icone = ResEdit.Data.IconFile.from(fs.readFileSync(ico));
  const grupos = ResEdit.Resource.IconGroupEntry.fromEntries(r.entries);
  const id = grupos.length ? grupos[0].id : 1, lang = grupos.length ? grupos[0].lang : 1033;
  ResEdit.Resource.IconGroupEntry.replaceIconsForResource(r.entries, id, lang, icone.icons.map(i => i.data));
  const vi = ResEdit.Resource.VersionInfo.fromEntries(r.entries)[0] || ResEdit.Resource.VersionInfo.createEmpty();
  const [a, b, c] = info.version.split('.').map(Number);
  vi.setFileVersion(a, b, c, 0, 1033); vi.setProductVersion(a, b, c, 0, 1033);
  const lng = vi.getAllLanguagesForStringValues()[0] || { lang: 1033, codepage: 1200 };
  vi.setStringValues(lng, {
    FileDescription: info.productName, ProductName: info.productName, CompanyName: 'KingBalas Ltd',
    LegalCopyright: info.copyright, OriginalFilename: `${ctx.packager.platformSpecificBuildOptions.executableName || ctx.packager.appInfo.productFilename}.exe`, InternalName: ctx.packager.platformSpecificBuildOptions.executableName || ctx.packager.appInfo.productFilename,
    FileVersion: info.version, ProductVersion: info.version,
  });
  vi.outputToResourceEntries(r.entries);
  r.outputResource(exeObj);
  fs.writeFileSync(exe, Buffer.from(exeObj.generate()));
  console.log('  • ícone e versão definidos em', path.basename(exe));
}
