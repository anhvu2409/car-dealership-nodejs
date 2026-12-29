export default function productImage(car) {
  return '/api/customer/products/' + encodeURIComponent(car._id) + '/photo';
}
