package com.dailytodo.app

import org.junit.jupiter.api.Assertions.*
import org.junit.jupiter.api.Test

class TodoUndoCodecTest {
  @Test fun `persisted completion token retains every original field after decode`() {
    val before=UndoTodoRow("exact","Judul panjang • 日本語","urgent",174L,false,null,-4096.25,12,34,"mint")
    val after=before.copy(isCompleted=true,completedAt=99,updatedAt=99)
    val token=TodoUndoToken("operation",before,after,"executed",1000)
    assertEquals(token,TodoUndoCodec.decode(token.id,TodoUndoCodec.encode(token)))
  }

  @Test fun `created task token keeps null before image and nullable dates`() {
    val after=UndoTodoRow("created","New","normal",null,false,null,0.0,12,12)
    val token=TodoUndoToken("operation",null,after,"prepared",1000)
    assertEquals(token,TodoUndoCodec.decode(token.id,TodoUndoCodec.encode(token)))
  }

  @Test fun `damaged token is rejected without inventing a before image`() {
    assertThrows(Exception::class.java) { TodoUndoCodec.decode("operation","{}") }
  }
}
