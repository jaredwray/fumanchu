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
- It is a `Set` or a `Map` with size 0
- It is an object with no keys

To use the helper directly as a block, for example `{{#isEmpty array}}...{{/isEmpty}}`, set the `legacyBlockHelpers` option. See [Legacy block helpers](/docs/nodejs/#legacy-block-helpers).

**Params**

* `collection` **{Array|Object|Set|Map}**: The collection to check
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

Block helper that iterates over an array, an object, or another iterable such as a `Set`. If an array is given, it iterates over each element with its index. If an object is given, it iterates over each key-value pair. If the collection is empty, null/undefined, or not an object, the inverse block is returned.

**Params**

* `collection` **{Object|Array|Iterable}**: The collection to iterate over
* `options` **{Object}**: Handlebars options object. Hash arguments are available in the block and the inverse block as `@` variables
* `returns` **{String}**

The item is the context of the block. The block has these variables, as in the built-in `each` helper:

* `@index`: The position of the item, from 0
* `@key`: The property name of an object, or the position of the item for an array or other iterable
* `@first`: `true` for the first item
* `@last`: `true` for the last item

Block parameters give the item and its key, for example `{{#iterate object as |value key|}}`.

For an iterable that is not an array, the helper iterates over the items that the iterable gives. For a `Map`, each item is a `[key, value]` pair.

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

<!-- array: ['a', 'b', 'c'] -->
{{#iterate array as |item index|}}{{index}}={{item}}{{#unless @last}}, {{/unless}}{{/iterate}}
<!-- results in: '0=a, 1=b, 2=c' -->

<!-- With inverse block for empty/invalid collections -->
{{#iterate emptyArray}}
  {{this}}
{{else}}
  No items found
{{/iterate}}
<!-- results in: 'No items found' -->
```
