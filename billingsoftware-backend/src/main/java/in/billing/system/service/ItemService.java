package in.billing.system.service;

import in.billing.system.io.ItemRequest;
import in.billing.system.io.ItemResponse;
import org.springframework.web.multipart.MultipartFile;

import java.io.IOException;
import java.util.List;

public interface ItemService {

    ItemResponse add(ItemRequest request) throws IOException;

    List<ItemResponse> fetchItems();

    void deleteItem(String itemId);
}
