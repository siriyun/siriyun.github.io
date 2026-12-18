'use strict';

const { escapeHTML, slugize, url_for } = require('hexo-util');
const navigation = new Map();
let collectionCount = 0;

// Generated collection pages have no source file to edit on GitHub.
hexo.once('ready', () => {
  const edit = hexo.extend.helper.get('post_edit');
  if (!edit) return;
  hexo.extend.helper.register('post_edit', function (source) {
    return source ? edit.call(this, source) : '';
  });
});

// NexT only adds badges to its built-in archive, category and tag menus.
hexo.extend.filter.register('after_render:html', html => {
  if (!hexo.theme.config.menu_settings?.badges) return html;
  return html.replace(
    /(<li class="menu-item menu-item-合集">\s*<a\b[^>]*>(?:<i\b[^>]*><\/i>)?合集)<\/a>/g,
    `$1<span class="badge">${collectionCount}</span></a>`
  );
});

hexo.extend.helper.register('collection_info', post => navigation.get(post.path));

hexo.extend.generator.register('collections', ({ posts }) => {
  navigation.clear();
  const groups = new Map();
  posts.sort('date', 1).forEach(post => {
    const name = typeof post.collection === 'string' && post.collection.trim();
    if (!name) return;
    if (!groups.has(name)) groups.set(name, []);
    groups.get(name).push(post);
  });

  collectionCount = groups.size;
  const routes = [];
  const cards = [];
  const paths = new Set();
  const url = path => escapeHTML(url_for.call(hexo, path));
  const order = post => post.collection_order ?? Infinity;
  function addPage(path, title, content) {
    routes.push({
      path: path + 'index.html',
      layout: 'page',
      data: { title: escapeHTML(title), content, comments: false, toc: { enable: false } }
    });
  }

  for (const [name, items] of groups) {
    const slug = slugize(name, { transform: 1 }) || 'series';
    let path = `collections/${slug}/`;
    for (let n = 2; paths.has(path); n++) path = `collections/${slug}-${n}/`;
    paths.add(path);
    items.sort((a, b) => order(a) - order(b));
    const rows = items.map((post, index) => {
      navigation.set(post.path, {
        name, path, position: index + 1, total: items.length, next: items[index + 1]
      });
      return `<li><a href="${url(post.path)}">${escapeHTML(post.title)}</a></li>`;
    });
    cards.push(`<a class="collection-card" href="${url(path)}">
      <strong>${escapeHTML(name)}</strong><span>${items.length} 篇 ›</span></a>`);
    addPage(path, name, `<ol>${rows.join('')}</ol>`);
  }
  addPage('collections/', '合集', cards.join('') || '<p>暂无合集</p>');
  return routes;
});
