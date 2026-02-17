package in.billing.system.service.impl;

import in.billing.system.entity.CategoryEntity;
import in.billing.system.entity.ItemEntity;
import in.billing.system.io.ItemRequest;
import in.billing.system.io.ItemResponse;
import in.billing.system.repository.CategoryRepository;
import in.billing.system.repository.ItemRepository;
import in.billing.system.service.ItemService;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;

import java.util.List;
import java.util.UUID;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
public class ItemServiceImpl implements ItemService {

    private final CategoryRepository categoryRepository;
    private final ItemRepository itemRepository;

    @Override
    public ItemResponse add(ItemRequest request) {

        CategoryEntity existingCategory = categoryRepository
                .findByCategoryId(request.getCategoryId())
                .orElseThrow(() ->
                        new RuntimeException("Category not found: " + request.getCategoryId()));

        ItemEntity newItem = convertToEntity(request);
        newItem.setCategory(existingCategory);

        newItem = itemRepository.save(newItem);

        return convertToResponse(newItem);
    }

    @Override
    public List<ItemResponse> fetchItems() {
        return itemRepository.findAll()
                .stream()
                .map(this::convertToResponse)
                .collect(Collectors.toList());
    }

    @Override
    public void deleteItem(String itemId) {

        ItemEntity existingItem = itemRepository
                .findByItemId(itemId)
                .orElseThrow(() ->
                        new RuntimeException("Item not found: " + itemId));

        itemRepository.delete(existingItem);
    }

    private ItemResponse convertToResponse(ItemEntity item) {
        return ItemResponse.builder()
                .itemId(item.getItemId())
                .name(item.getName())
                .description(item.getDescription())
                .price(item.getPrice())
                .categoryName(item.getCategory().getName())
                .categoryId(item.getCategory().getCategoryId())
                .createdAt(item.getCreatedAt())
                .updatedAt(item.getUpdatedAt())
                .build();
    }

    private ItemEntity convertToEntity(ItemRequest request) {
        return ItemEntity.builder()
                .itemId(UUID.randomUUID().toString())
                .name(request.getName())
                .description(request.getDescription())
                .price(request.getPrice())
                .build();
    }
}
