---
title: Collection Helpers
description: >
    Handlebars provides a set of built-in helpers for working with collections. These helpers are used to manipulate and format collections, making it easier to work with data in templates.
order: 9
---

> **Availability:** Registered in both the Node and browser builds.

## Table of Contents

## {{isEmpty}}

Inline, subexpression, or block helper that returns true (or the block) if the given collection is empty, or false (or the inverse block, if supplied) if the collection is not empty.

A collection is considered empty if:
- It is `null` or `undefined`
- It is an array with length 0
- It is an object with no keys

To use the helper directly as a block, for example `{{#isEmpty array}}...{{/isEmpty}}`, set the `legacyBlockHelpers` option. See [Legacy block helpers](/docs/nodejs/#legacy-block-helpers).

**Params**

* `collection` **{Array|Object}**: The collection to check
* `returns` **{Boolean}**

**Example**

```handlebars
<!-- array: [] -->
{{#if (isEmpty array)}}
  Array is empty
{{else}}
  Array has items
{{/if}}
<!-- results in: 'Array is empty' -->

<!-- object: {} -->
{{#if (isEmpty object)}}
  Object is empty
{{/if}}

<!-- array: ['a', 'b'] -->
{{#if (isEmpty array)}}
  Empty
{{else}}
  Has {{array.length}} items
{{/if}}
<!-- results in: 'Has 2 items' -->
```

## {{iterate}}

Block helper that iterates over an array or object. If an array is given, it iterates over each element with its index. If an object is given, it iterates over each key-value pair. If the collection is empty, null/undefined, or not an array or object, the inverse block is returned.

**Params**

* `collection` **{Object|Array}**: The collection to iterate over
* `options` **{Object}**: Handlebars options object. Hash arguments are available in the block and the inverse block as `@` variables
* `returns` **{String}**

The item is the context of the block. `@index` is the array index, and `@key` is the property name.

**Example**

```handlebars
<!-- array: ['a', 'b', 'c'] -->
{{#iterate array}}
  Index {{@index}}: {{this}}
{{/iterate}}
<!-- results in:
  Index 0: a
  Index 1: b
  Index 2: c
-->

<!-- object: {name: 'John', age: 30} -->
{{#iterate object}}
  {{@key}}: {{this}}
{{/iterate}}
<!-- results in:
  name: John
  age: 30
-->

<!-- With inverse block for empty/invalid collections -->
{{#iterate emptyArray}}
  {{this}}
{{else}}
  No items found
{{/iterate}}
<!-- results in: 'No items found' -->
```
