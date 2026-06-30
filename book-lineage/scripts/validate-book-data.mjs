import fs from "node:fs";

const books = JSON.parse(fs.readFileSync("book-lineage/data/books.json", "utf8"));
const ratings = JSON.parse(fs.readFileSync("book-lineage/data/ratings.json", "utf8"));

const bookIds = new Set();

for (const book of books) {
  if (!book.id || !book.title || !book.year) {
    throw new Error(`Invalid book record: ${JSON.stringify(book)}`);
  }

  if (bookIds.has(book.id)) {
    throw new Error(`Duplicate book id: ${book.id}`);
  }

  bookIds.add(book.id);
}

for (const rating of ratings) {
  if (!bookIds.has(rating.bookId)) {
    throw new Error(`Rating references unknown book: ${rating.bookId}`);
  }

  if (!Number.isFinite(rating.rating) || rating.rating < 0 || rating.rating > 5) {
    throw new Error(`Invalid rating for ${rating.bookId}`);
  }
}

console.log(JSON.stringify({
  ok: true,
  books: books.length,
  ratings: ratings.length
}, null, 2));
