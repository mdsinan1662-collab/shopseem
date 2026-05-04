// src/lib/sanity/schema.ts
// Sanity CMS Schema Definitions
// Deploy these via Sanity Studio: https://www.sanity.io/manage

export const postSchema = {
  name: 'post',
  title: 'Blog Post',
  type: 'document',
  fields: [
    { name: 'title',       title: 'Title',        type: 'string',   validation: (R: any) => R.required() },
    { name: 'slug',        title: 'Slug',         type: 'slug',     options: { source: 'title', maxLength: 96 } },
    { name: 'author',      title: 'Author',       type: 'reference', to: [{ type: 'author' }] },
    { name: 'mainImage',   title: 'Main Image',   type: 'image',    options: { hotspot: true } },
    { name: 'categories',  title: 'Categories',   type: 'array',    of: [{ type: 'reference', to: [{ type: 'category' }] }] },
    { name: 'publishedAt', title: 'Published At', type: 'datetime' },
    { name: 'excerpt',     title: 'Excerpt',      type: 'text',     rows: 3 },
    {
      name: 'body', title: 'Body', type: 'array',
      of: [
        { type: 'block' },
        { type: 'image', options: { hotspot: true } },
      ],
    },
  ],
  preview: {
    select: { title: 'title', media: 'mainImage', subtitle: 'publishedAt' },
  },
};

export const authorSchema = {
  name: 'author',
  title: 'Author',
  type: 'document',
  fields: [
    { name: 'name',  title: 'Name',  type: 'string' },
    { name: 'image', title: 'Image', type: 'image', options: { hotspot: true } },
    { name: 'bio',   title: 'Bio',   type: 'array', of: [{ type: 'block' }] },
  ],
};

export const categorySchema = {
  name: 'category',
  title: 'Category',
  type: 'document',
  fields: [
    { name: 'title',       title: 'Title',       type: 'string' },
    { name: 'description', title: 'Description', type: 'text' },
  ],
};

export const sizeGuideSchema = {
  name: 'sizeGuide',
  title: 'Size Guide',
  type: 'document',
  fields: [
    { name: 'title',       title: 'Title',       type: 'string' },
    { name: 'description', title: 'Description', type: 'text' },
    {
      name: 'women', title: "Women's Sizes", type: 'object',
      fields: ['XS','S','M','L','XL','XXL'].map(s => ({
        name: s.toLowerCase().replace('+', 'plus'),
        title: s, type: 'object',
        fields: [
          { name: 'chest',  title: 'Chest (cm)',  type: 'number' },
          { name: 'waist',  title: 'Waist (cm)',  type: 'number' },
          { name: 'hips',   title: 'Hips (cm)',   type: 'number' },
          { name: 'length', title: 'Length (cm)', type: 'number' },
        ],
      })),
    },
    {
      name: 'men', title: "Men's Sizes", type: 'object',
      fields: ['XS','S','M','L','XL','XXL'].map(s => ({
        name: s.toLowerCase(),
        title: s, type: 'object',
        fields: [
          { name: 'chest',     title: 'Chest (cm)',     type: 'number' },
          { name: 'waist',     title: 'Waist (cm)',     type: 'number' },
          { name: 'shoulder',  title: 'Shoulder (cm)',  type: 'number' },
          { name: 'length',    title: 'Length (cm)',    type: 'number' },
        ],
      })),
    },
  ],
};

export const lookbookSchema = {
  name: 'lookbook',
  title: 'Lookbook',
  type: 'document',
  fields: [
    { name: 'title',       title: 'Title',       type: 'string' },
    { name: 'slug',        title: 'Slug',        type: 'slug', options: { source: 'title' } },
    { name: 'coverImage',  title: 'Cover Image', type: 'image', options: { hotspot: true } },
    { name: 'description', title: 'Description', type: 'text' },
    { name: 'publishedAt', title: 'Published',   type: 'datetime' },
    {
      name: 'items', title: 'Lookbook Items', type: 'array',
      of: [{
        type: 'object',
        fields: [
          { name: 'image',      title: 'Image',      type: 'image' },
          { name: 'caption',    title: 'Caption',    type: 'string' },
          { name: 'product_id', title: 'Product ID', type: 'string' },
        ],
      }],
    },
  ],
};

// All schemas to register in Sanity Studio
export const allSchemas = [postSchema, authorSchema, categorySchema, sizeGuideSchema, lookbookSchema];
