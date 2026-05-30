import asyncio
import json
import websockets
import threading

def start_listener(tnt_queue, tnt_superchat_queue, fast_slow_queue, big_queue, pickaxe_queue, mega_tnt_queue):
    # Beğeni sayacı için global değişken
    total_likes = 0
    
    async def listen():
        nonlocal total_likes
        uri = "ws://localhost:8080"
        try:
            async with websockets.connect(uri) as websocket:
                print("TikTok WebSocket'e bağlanıldı.")
                while True:
                    try:
                        message = await websocket.recv()
                        data = json.loads(message)
                        
                        # Beğeni kontrolü
                        if data.get("type") == "like":
                            author = data.get("username", "Anonim")
                            like_count = data.get("likeCount", 1)
                            total_likes += like_count
                            
                            print(f"❤️ BEĞENİ: {author} - {like_count} beğeni (Toplam: {total_likes})")
                            
                            # Her 5000 beğenide bir MegaTNT düşür
                            if total_likes >= 5000:
                                mega_tnt_queue.append("TikTok Beğenileri")
                                print(f"💥 MEGA TNT: TikTok Beğenileri - {total_likes} beğeni")
                                total_likes = 0  # Sayacı sıfırla
                            
                            continue  # Beğeni işlendikten sonra diğer kontrollere geçme
                        
                        # Hediye kontrolü
                        if data.get("type") == "gift":
                            print(f"[DEBUG] Hediye mesajı alındı: {data}")  # Tüm hediye verisini logla
                            author = data.get("username", "Anonim")
                            diamond_count = int(data.get("diamondCount", 0))  # String olarak gelirse int'e çevir
                            repeat_count = int(data.get("repeatCount", 1))
                            gift_name = data.get("giftName", "Bilinmeyen Hediye")
                            
                            print(f"[DEBUG] Hediye detayları:")
                            print(f"  - Kullanıcı: {author}")
                            print(f"  - Hediye: {gift_name}")
                            print(f"  - Jeton: {diamond_count}")
                            print(f"  - Tekrar: {repeat_count}")
                            
                            # Her jeton için 1 TNT düşür
                            tnt_count = diamond_count  # Jeton sayısı kadar TNT
                            
                            if tnt_count > 0:
                                print(f"🎁 HEDİYE: {author} - {gift_name} ({diamond_count} jeton) = {tnt_count} TNT")
                                
                                # Hediyenin jeton değerine göre TNT düşür
                                for _ in range(tnt_count):
                                    tnt_queue.append(author)
                                
                                # Eğer jeton değeri yüksekse (örneğin 1000'den fazla) MegaTNT düşür
                                if diamond_count >= 1000:
                                    print(f"💥 MEGA TNT: {author} - {diamond_count} jeton")
                                    mega_tnt_queue.append(author)
                            else:
                                print(f"[DEBUG] Uyarı: {author} için hesaplanan TNT sayısı 0 veya geçersiz")
                            
                            continue  # Hediye işlendikten sonra diğer kontrollere geçme
                        
                        # Normal mesaj kontrolü
                        if data.get("type") == "chat":  # Sadece chat mesajlarını işle
                            author = data.get("username", "unknown")
                            text = data.get("content", "").lower().strip()

                            print(f"[TIKTOK] Mesaj alındı: {author}: {text}")  # Debug için

                            # TNT komutu
                            if "tnt" in text and author not in tnt_queue:
                                tnt_queue.append(author)
                                print(f"💣 TNT: {author}")

                            # Fast/Slow komutları
                            if "fast" in text and author not in [entry[0] for entry in fast_slow_queue]:
                                fast_slow_queue.append((author, "Fast"))
                                print(f"⚡ FAST: {author}")
                            elif "slow" in text and author not in [entry[0] for entry in fast_slow_queue]:
                                fast_slow_queue.append((author, "Slow"))
                                print(f"🐢 SLOW: {author}")

                            # Big komutu
                            if "big" in text and author not in big_queue:
                                big_queue.append(author)
                                print(f"🔍 BIG: {author}")

                            # Pickaxe komutları
                            if "wood" in text and author not in [entry[0] for entry in pickaxe_queue]:
                                pickaxe_queue.append((author, "wooden_pickaxe"))
                                print(f"🪓 WOOD: {author}")
                            elif "stone" in text and author not in [entry[0] for entry in pickaxe_queue]:
                                pickaxe_queue.append((author, "stone_pickaxe"))
                                print(f"🪨 STONE: {author}")
                            elif "iron" in text and author not in [entry[0] for entry in pickaxe_queue]:
                                pickaxe_queue.append((author, "iron_pickaxe"))
                                print(f"⛏ IRON: {author}")
                            elif "gold" in text and author not in [entry[0] for entry in pickaxe_queue]:
                                pickaxe_queue.append((author, "golden_pickaxe"))
                                print(f"🏆 GOLD: {author}")
                            elif "diamond" in text and author not in [entry[0] for entry in pickaxe_queue]:
                                pickaxe_queue.append((author, "diamond_pickaxe"))
                                print(f"💎 DIAMOND: {author}")
                            elif "netherite" in text and author not in [entry[0] for entry in pickaxe_queue]:
                                pickaxe_queue.append((author, "netherite_pickaxe"))
                                print(f"🔥 NETHERITE: {author}")
                            
                            continue  # Chat mesajı işlendikten sonra diğer kontrollere geçme

                    except json.JSONDecodeError as e:
                        print(f"[TIKTOK] JSON hatası: {e}")
                    except Exception as e:
                        print(f"[TIKTOK] Mesaj işleme hatası: {e}")

        except Exception as e:
            print("[TIKTOK] WebSocket Hatası:", e)
            # Bağlantı koptuğunda yeniden bağlanmayı dene
            await asyncio.sleep(5)
            return await listen()

    def run():
        asyncio.run(listen())

    thread = threading.Thread(target=run, daemon=True)
    thread.start()
