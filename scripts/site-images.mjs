import sharp from 'sharp';
import { mkdir, writeFile } from 'node:fs/promises';
import { join } from 'node:path';

// Work only on static, same-site images after Astro has rendered its HTML.
export function siteImages(root) {
  const sources = new Map();
  async function prepare(src, gallery) {
    const input = join(root, src);
    const { width, height } = await sharp(input).metadata();
    if (!width || !height) throw Error('Image size unavailable: ' + src);
    const sizes = [];
    if (gallery) {
      for (const w of [360, 640]) {
        if (width <= w) continue;
        const path = '/thumbs/' + w + src;
        const output = join(root, path);
        await mkdir(join(output, '..'), { recursive: true });
        await sharp(input).resize({width:w}).webp({quality:76}).toFile(output);
        sizes.push(path+' '+w+'w');
      }
    }
    return {width,height,sizes};
  }
  return async function enrich(file, html) {
    const tags = [...html.matchAll(/<img\b[^>]*>/g)];
    for (const [tag] of tags) {
      const src = tag.match(/\ssrc="(\/[^"]+)"/)?.[1];
      if (!src || src.includes('..') || src.startsWith('//')) continue;
      const gallery = tag.includes('data-thumbnail');
      const key = src + ':' + gallery;
      if (!sources.has(key)) sources.set(key, prepare(src, gallery));
      const {width,height,sizes} = await sources.get(key);
      const attrs = ['width="'+width+'"', 'height="'+height+'"'];
      if (sizes.length) {
        attrs.push('srcset="'+[...sizes,src+' '+width+'w'].join(', ')+'"',
          'sizes="(max-width: 640px) 90vw, (max-width: 960px) 45vw, 360px"');
      }
      const updated = tag.replace(/\s(?:width|height)="[^"]*"/g,'').replace('<img ', '<img '+attrs.join(' ')+' ');
      html = html.replace(tag, () => updated);
    }
    await writeFile(file, html);
    return html;
  };
}
